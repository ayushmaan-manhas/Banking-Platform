<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Base for every customer/admin notification. One payload shape for the in-app bell:
 * { kind, title, body, level, link }.
 *
 * - Queued (ShouldQueue) so a slow mail server never slows down a payment request.
 * - afterCommit(): dispatched only once the surrounding DB transaction commits, so a
 *   worker can never pick it up before the data it describes is visible, and a
 *   rolled-back payment never sends a "payment completed" email.
 * - The database channel runs on the sync connection: the bell updates immediately,
 *   only email waits for the queue worker.
 */
abstract class BankNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct()
    {
        $this->afterCommit();
    }

    /** @return array{kind: string, title: string, body: string, level: string, link: ?string} */
    abstract protected function payload(): array;

    protected function sendsMail(): bool
    {
        return false;
    }

    public function via(object $notifiable): array
    {
        return $this->sendsMail() ? ['database', 'mail'] : ['database'];
    }

    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    public function toArray(object $notifiable): array
    {
        return $this->payload();
    }

    public function databaseType(object $notifiable): string
    {
        return $this->payload()['kind'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $p = $this->payload();

        $mail = (new MailMessage)
            ->subject($p['title'].' | BankTech')
            ->greeting('Hello'.(isset($notifiable->first_name) ? ' '.$notifiable->first_name : '').',')
            ->line($p['body']);

        if ($p['link']) {
            $mail->action('Open BankTech', url($p['link']));
        }

        return $mail->line('If you did not expect this message, contact us from the Support page in the app.');
    }
}
