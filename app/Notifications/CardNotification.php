<?php

namespace App\Notifications;

use App\Models\Card;

class CardNotification extends BankNotification
{
    public function __construct(public Card $card, public string $event)
    {
        parent::__construct();
    }

    protected function payload(): array
    {
        $kind = $this->card->type === 'virtual' ? 'virtual card' : 'card';
        $last4 = $this->card->pan_last4 ? " ending {$this->card->pan_last4}" : '';
        $reason = $this->card->decision_reason ? " Reason: {$this->card->decision_reason}" : '';

        [$title, $body, $level] = match ($this->event) {
            'issued' => ['Your card is ready', "Your {$kind}{$last4} is active and ready to use.", 'success'],
            // No digits here: typing the last 4 from the plastic is the activation check.
            'shipped' => ['Your card is on its way', 'Your new card has been posted. When it arrives, activate it in the app with the last 4 digits printed on it.', 'success'],
            'rejected' => ['Card request declined', "Your {$kind} request was declined.{$reason}", 'danger'],
            'blocked' => ['Card blocked', "Your {$kind}{$last4} has been blocked by BankTech.{$reason}", 'danger'],
            default => ['Card update', "Your {$kind}{$last4} was updated.", 'info'],
        };

        return ['kind' => 'card', 'title' => $title, 'body' => $body, 'level' => $level, 'link' => '/app/cards'];
    }

    protected function sendsMail(): bool
    {
        return true;
    }
}
