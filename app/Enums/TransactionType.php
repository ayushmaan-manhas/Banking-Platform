<?php

namespace App\Enums;

enum TransactionType: string
{
    case InternalTransfer = 'internal_transfer';
    case Sepa = 'sepa';
    case SepaInstant = 'sepa_instant';
    case Swift = 'swift';
    case Deposit = 'deposit';

    public function label(): string
    {
        return match ($this) {
            self::InternalTransfer => 'BankTech transfer',
            self::Sepa => 'SEPA Credit Transfer',
            self::SepaInstant => 'SEPA Instant',
            self::Swift => 'International (SWIFT)',
            self::Deposit => 'Incoming deposit',
        };
    }

    public function arrival(): string
    {
        return match ($this) {
            self::InternalTransfer, self::SepaInstant => 'Within seconds of approval',
            self::Sepa => '1 business day',
            self::Swift => '1-4 business days',
            self::Deposit => 'Immediate',
        };
    }

    /** Payment types a customer can send (deposits are admin-only). */
    public static function outgoing(): array
    {
        return [self::InternalTransfer, self::Sepa, self::SepaInstant, self::Swift];
    }

    /** The bank's settlement account an external payment is booked against. */
    public function settlementAccount(): ?string
    {
        return match ($this) {
            self::Sepa, self::SepaInstant => 'sepa_settlement',
            self::Swift => 'swift_settlement',
            self::Deposit => 'incoming_settlement',
            self::InternalTransfer => null,
        };
    }
}
