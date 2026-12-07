<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\TicketResource;
use App\Models\Announcement;
use App\Models\ContactMessage;
use App\Models\SupportTicket;
use App\Services\AuditLogger;
use App\Services\SupportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;

/** Tickets, announcements to all customers, and public contact-form messages. */
class SupportController extends Controller
{
    public function __construct(private readonly SupportService $support) {}

    // ------------------------------------------------------------- tickets

    public function tickets(Request $request): AnonymousResourceCollection
    {
        return TicketResource::collection(
            SupportTicket::query()
                ->when($request->query('status', 'open') !== 'all', fn ($q) => $q->where('status', $request->query('status', 'open')))
                ->when($request->query('priority'), fn ($q, $v) => $q->where('priority', $v))
                ->when($request->query('q'), fn ($q, $v) => $q->where(fn ($w) => $w
                    ->where('reference', 'like', "%{$v}%")
                    ->orWhere('subject', 'like', "%{$v}%")))
                ->with('user')
                ->withCount('messages')
                ->orderByRaw("CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END")
                ->oldest('last_reply_at')
                ->paginate(20)
        );
    }

    public function ticket(string $id): TicketResource
    {
        return new TicketResource(SupportTicket::query()->with(['user', 'messages.author', 'transaction'])->findOrFail($id));
    }

    public function replyTicket(Request $request, string $id): TicketResource
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'min:2', 'max:5000'],
            'attachment' => ['nullable', File::types(['jpg', 'jpeg', 'png', 'pdf'])->max(5 * 1024)],
        ]);

        $ticket = SupportTicket::query()->findOrFail($id);
        $this->support->reply($ticket, $request->user(), $data['message'], $request->file('attachment'));

        return $this->ticket($id);
    }

    public function updateTicket(Request $request, string $id, AuditLogger $audit): TicketResource
    {
        $data = $request->validate([
            'priority' => ['sometimes', Rule::in(SupportTicket::PRIORITIES)],
            'category' => ['sometimes', Rule::in(array_keys(SupportTicket::CATEGORIES))],
        ]);

        $ticket = SupportTicket::query()->findOrFail($id);
        $ticket->forceFill($data)->save();
        $audit->log('ticket.updated', $ticket, $data);

        return $this->ticket($id);
    }

    public function closeTicket(Request $request, string $id): TicketResource
    {
        $this->support->close(SupportTicket::query()->findOrFail($id), $request->user());

        return $this->ticket($id);
    }

    public function ticketAttachment(string $id, int $message)
    {
        return $this->support->attachmentResponse(SupportTicket::query()->findOrFail($id)->messages()->findOrFail($message));
    }

    // ------------------------------------------------------- announcements

    public function announcements(): JsonResponse
    {
        $page = Announcement::query()->with('author:id,first_name,last_name')->latest()->paginate(20);

        return response()->json([
            'data' => collect($page->items())->map(fn (Announcement $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'body' => $a->body,
                'level' => $a->level,
                'author' => $a->author?->name,
                'recipients_count' => $a->recipients_count,
                'delivered_at' => $a->delivered_at?->toIso8601String(),
                'created_at' => $a->created_at?->toIso8601String(),
            ]),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function announce(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:120'],
            'body' => ['required', 'string', 'min:3', 'max:2000'],
            'level' => ['nullable', Rule::in(['info', 'success', 'warning', 'danger'])],
        ]);

        $announcement = $this->support->announce($request->user(), $data);

        return response()->json([
            'message' => 'Announcement queued for delivery to all active customers.',
            'data' => ['id' => $announcement->id],
        ], 201);
    }

    public function deleteAnnouncement(string $id): JsonResponse
    {
        $this->support->deleteAnnouncement(Announcement::query()->findOrFail($id));

        return response()->json(['message' => 'Announcement deleted and removed from customer inboxes.']);
    }

    // ------------------------------------------------- contact form messages

    public function messages(Request $request): JsonResponse
    {
        $page = ContactMessage::query()
            ->when($request->query('filter') === 'unread', fn ($q) => $q->whereNull('read_at'))
            ->latest()
            ->paginate(20);

        return response()->json([
            'data' => $page->items(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'unread' => ContactMessage::query()->whereNull('read_at')->count(),
            ],
        ]);
    }

    public function readMessage(string $id): JsonResponse
    {
        $message = ContactMessage::query()->findOrFail($id);
        $message->forceFill(['read_at' => $message->read_at ?? now()])->save();

        return response()->json(['data' => $message]);
    }

    public function deleteMessage(string $id): JsonResponse
    {
        ContactMessage::query()->findOrFail($id)->delete();

        return response()->json(['message' => 'Message deleted.']);
    }
}
