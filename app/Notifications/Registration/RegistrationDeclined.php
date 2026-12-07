<?php

namespace App\Notifications\Registration;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Carries only scalars: the application row is already deleted when this is sent. */
class RegistrationDeclined extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public string $firstName,
        public string $reference,
        public ?string $reason,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $mail = (new MailMessage)
            ->subject('Your BankTech application | BankTech')
            ->greeting("Hello {$this->firstName},")
            ->line("We are sorry: we cannot open an account for application {$this->reference} at this time.");

        if ($this->reason) {
            $mail->line("Reason: {$this->reason}");
        }

        return $mail
            ->line('Your application data and identity document have been deleted from our systems.')
            ->line('You are welcome to apply again at any time.');
    }
}
