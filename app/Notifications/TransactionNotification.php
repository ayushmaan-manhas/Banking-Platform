<?php

namespace App\Notifications;

use App\Models\Transaction;

class TransactionNotification extends BankNotification
{
    public function __construct(public Transaction $transaction, public string $event)
    {
        parent::__construct();
    }

    protected function payload(): array
    {
        $tx = $this->transaction;
        $amount = number_format($tx->amount_minor / 100, 2, ',', '.').' EUR';
        $who = $tx->counterparty_name ?? 'the recipient';
        $reason = $tx->decision_reason ? " Reason: {$tx->decision_reason}" : '';

        [$title, $body, $level] = match ($this->event) {
            'completed' => ['Payment sent', "{$amount} to {$who} has been sent ({$tx->reference}).", 'success'],
            'received' => ['Money received', "You received {$amount} from {$who}.", 'success'],
            'deposit' => ['Deposit received', "{$amount} was credited to your account ({$tx->reference}).", 'success'],
            'rejected' => ['Payment rejected', "Your payment of {$amount} to {$who} was rejected and the funds released.{$reason}", 'danger'],
            'cancelled' => ['Payment cancelled', "Your payment of {$amount} to {$who} was cancelled by BankTech and the funds released.{$reason}", 'warning'],
            'reversed' => ['Transaction reversed', "Transaction {$tx->reference} ({$amount}) was reversed.{$reason}", 'warning'],
            default => ['Transaction update', "Transaction {$tx->reference} was updated.", 'info'],
        };

        return [
            'kind' => 'transaction',
            'title' => $title,
            'body' => $body,
            'level' => $level,
            'link' => '/app/transactions?id='.$tx->id,
        ];
    }

    protected function sendsMail(): bool
    {
        return in_array($this->event, ['completed', 'received', 'deposit', 'rejected', 'cancelled', 'reversed'], true);
    }
}
