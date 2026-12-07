<?php

namespace App\Services;

use App\Exceptions\BankingException;
use App\Jobs\DeliverAnnouncement;
use App\Models\Announcement;
use App\Models\SupportTicket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Notifications\AdminAlert;
use App\Notifications\SimpleNotification;
use App\Support\Reference;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Support tickets (customer <-> bank conversations) and admin announcements. */
class SupportService
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function openTicket(User $user, array $data, ?UploadedFile $attachment): SupportTicket
    {
        $transactionId = null;
        if (! empty($data['transaction_reference'])) {
            $transactionId = $user->transactions()->where('reference', strtoupper($data['transaction_reference']))->value('id');
            if (! $transactionId) {
                throw new BankingException('No transaction of yours has that reference.', 'TRANSACTION_NOT_FOUND');
            }
        }

        $ticket = DB::transaction(function () use ($user, $data, $attachment, $transactionId) {
            $ticket = $user->supportTickets()->create([
                'reference' => Reference::make('TK', 6),
                'subject' => $data['subject'],
                'category' => $data['category'],
                'priority' => $data['priority'] ?? 'normal',
                'status' => SupportTicket::STATUS_OPEN,
                'transaction_id' => $transactionId,
                'last_reply_at' => now(),
                'last_reply_by' => 'customer',
            ]);

            $this->addMessage($ticket, $user, $data['message'], $attachment, false);

            return $ticket;
        });

        AdminAlert::send('ticket', 'New support ticket', "{$ticket->reference}: {$ticket->subject}", '/admin/tickets/'.$ticket->id);

        return $ticket;
    }

    public function reply(SupportTicket $ticket, User $author, string $body, ?UploadedFile $attachment): TicketMessage
    {
        $isStaff = $author->isAdmin();

        $message = DB::transaction(function () use ($ticket, $author, $body, $attachment, $isStaff) {
            $message = $this->addMessage($ticket, $author, $body, $attachment, $isStaff);

            // Customer writes -> ball is in the bank's court (reopens a closed ticket);
            // staff writes -> waiting for the customer.
            $ticket->forceFill([
                'status' => $isStaff ? SupportTicket::STATUS_ANSWERED : SupportTicket::STATUS_OPEN,
                'last_reply_at' => now(),
                'last_reply_by' => $isStaff ? 'staff' : 'customer',
                'closed_at' => null,
            ])->save();

            return $message;
        });

        if ($isStaff) {
            $ticket->user->notify(new SimpleNotification(
                'ticket',
                "Reply on {$ticket->reference}",
                'BankTech support answered: "'.str($body)->limit(120).'"',
                'info',
                '/app/support/'.$ticket->id,
                mail: true,
            ));
        } else {
            AdminAlert::send('ticket', "Customer replied on {$ticket->reference}", (string) str($body)->limit(120), '/admin/tickets/'.$ticket->id);
        }

        return $message;
    }

    public function close(SupportTicket $ticket, User $actor): SupportTicket
    {
        $ticket->forceFill(['status' => SupportTicket::STATUS_CLOSED, 'closed_at' => now()])->save();

        if ($actor->isAdmin()) {
            $this->audit->log('ticket.closed', $ticket, ['reference' => $ticket->reference]);
            $ticket->user->notify(new SimpleNotification(
                'ticket', "{$ticket->reference} closed", "Your ticket \"{$ticket->subject}\" was closed. Reply to it any time to reopen it.", 'info', '/app/support/'.$ticket->id,
            ));
        }

        return $ticket;
    }

    public function announce(User $admin, array $data): Announcement
    {
        $announcement = Announcement::create([
            'title' => $data['title'],
            'body' => $data['body'],
            'level' => $data['level'] ?? 'info',
            'created_by' => $admin->id,
        ]);

        DeliverAnnouncement::dispatch($announcement);
        $this->audit->log('announcement.sent', $announcement, ['title' => $announcement->title]);

        return $announcement;
    }

    public function deleteAnnouncement(Announcement $announcement): void
    {
        // Rare admin operation: a LIKE scan over notification payloads is acceptable here.
        DB::table('notifications')
            ->where('type', 'announcement')
            ->where('data', 'like', '%"announcement_id":"'.$announcement->id.'"%')
            ->delete();

        $this->audit->log('announcement.deleted', $announcement, ['title' => $announcement->title]);
        $announcement->delete();
    }

    private function addMessage(SupportTicket $ticket, User $author, string $body, ?UploadedFile $attachment, bool $isStaff): TicketMessage
    {
        $path = $attachment?->store("tickets/{$ticket->id}", 'local');

        return $ticket->messages()->create([
            'author_id' => $author->id,
            'is_staff' => $isStaff,
            'body' => $body,
            'attachment_path' => $path,
            'attachment_name' => $attachment ? mb_substr($attachment->getClientOriginalName(), 0, 160) : null,
        ]);
    }

    public function attachmentResponse(TicketMessage $message)
    {
        abort_unless($message->attachment_path && Storage::disk('local')->exists($message->attachment_path), 404);

        return Storage::disk('local')->download($message->attachment_path, $message->attachment_name);
    }
}
