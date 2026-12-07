<?php

namespace App\Notifications\Registration;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Carries scalars, not the model: if an admin declines (= deletes) the application
 * before the worker sends this, a serialised model would fail to load.
 */
class RegistrationReceived extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public string $firstName, public string $reference)
    {
        $this->afterCommit();
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('We received your application | BankTech')
            ->greeting("Hello {$this->firstName},")
            ->line("Thank you for applying for a BankTech account. Your application reference is **{$this->reference}**.")
            ->line('Our team reviews every application and identity document by hand, usually within one business day.')
            ->line('You will receive another email as soon as your account is ready. You cannot sign in until then.');
    }
}
