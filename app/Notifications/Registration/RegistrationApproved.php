<?php

namespace App\Notifications\Registration;

use App\Models\Account;
use App\Models\User;
use App\Notifications\BankNotification;
use Illuminate\Notifications\Messages\MailMessage;

class RegistrationApproved extends BankNotification
{
    public function __construct(public User $user, public Account $account)
    {
        parent::__construct();
    }

    protected function payload(): array
    {
        return [
            'kind' => 'welcome',
            'title' => 'Welcome to BankTech',
            'body' => 'Your account is open. Set your transaction PIN to start sending money.',
            'level' => 'success',
            'link' => '/app',
        ];
    }

    protected function sendsMail(): bool
    {
        return true;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $iban = trim(chunk_split($this->account->iban, 4, ' '));

        return (new MailMessage)
            ->subject('Your BankTech account is open')
            ->greeting("Welcome, {$this->user->first_name}!")
            ->line('Your application has been approved and your EUR account is ready.')
            ->line("**IBAN:** {$iban}")
            ->line('**BIC:** '.config('banktech.bic'))
            ->action('Sign in to BankTech', url('/login'))
            ->line('Sign in with the email address and the password you chose when applying. You will be asked to create a 6-digit transaction PIN.');
    }
}
