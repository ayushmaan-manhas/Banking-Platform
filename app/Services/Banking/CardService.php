<?php

namespace App\Services\Banking;

use App\Enums\CardStatus;
use App\Exceptions\BankingException;
use App\Models\Account;
use App\Models\Card;
use App\Models\User;
use App\Notifications\CardNotification;
use App\Services\AuditLogger;
use App\Services\SettingsService;
use Illuminate\Support\Facades\DB;

class CardService
{
    private const MAX_OPEN_CARDS = 3;

    public function __construct(
        private readonly AuditLogger $audit,
        private readonly SettingsService $settings,
    ) {}

    public function request(User $user, Account $account, string $type, string $design): Card
    {
        if (! $account->isActive()) {
            throw BankingException::accountNotActive();
        }

        $open = $user->cards()->whereIn('status', [
            CardStatus::Requested, CardStatus::Shipped, CardStatus::Active, CardStatus::Frozen,
        ])->count();

        if ($open >= self::MAX_OPEN_CARDS) {
            throw BankingException::limitExceeded('You can hold at most '.self::MAX_OPEN_CARDS.' cards (including pending requests).');
        }

        $card = $user->cards()->create([
            'account_id' => $account->id,
            'type' => $type,
            'cardholder_name' => $this->embossName($user),
            'design' => $design,
            'status' => CardStatus::Requested,
            'requested_at' => now(),
        ]);

        $this->audit->log('card.requested', $card, ['type' => $type]);

        return $card;
    }

    /** Admin approves a request (or issues directly): generates PAN, CVV, expiry. */
    public function issue(Card $card, User $admin): Card
    {
        $card = DB::transaction(function () use ($card, $admin) {
            $card = Card::query()->lockForUpdate()->findOrFail($card->id);
            if ($card->status !== CardStatus::Requested) {
                throw BankingException::invalidTransition($card->status->value, 'issued');
            }

            $pan = $this->generatePan();
            $expiry = now()->addYears((int) config('banktech.card_validity_years'));

            $card->forceFill([
                'pan_encrypted' => $pan,
                'pan_fingerprint' => self::fingerprint($pan),
                'pan_last4' => substr($pan, -4),
                'cvv_encrypted' => str_pad((string) random_int(0, 999), 3, '0', STR_PAD_LEFT),
                'expiry_month' => (int) $expiry->format('n'),
                'expiry_year' => (int) $expiry->format('Y'),
                // Virtual cards work immediately; physical ones are posted and activated
                // by the customer when they arrive.
                'status' => $card->type === 'virtual' ? CardStatus::Active : CardStatus::Shipped,
                'decided_by' => $admin->id,
                'issued_at' => now(),
            ])->save();

            return $card;
        });

        $this->audit->log('card.issued', $card, ['last4' => $card->pan_last4]);
        $card->user->notify(new CardNotification($card, $card->status === CardStatus::Active ? 'issued' : 'shipped'));

        return $card;
    }

    public function reject(Card $card, User $admin, string $reason): Card
    {
        $this->transition($card, [CardStatus::Requested], CardStatus::Rejected, [
            'decided_by' => $admin->id,
            'decision_reason' => $reason,
        ]);
        $this->audit->log('card.rejected', $card, ['reason' => $reason]);
        $card->user->notify(new CardNotification($card, 'rejected'));

        return $card;
    }

    public function block(Card $card, User $admin, string $reason): Card
    {
        $this->transition($card, [CardStatus::Active, CardStatus::Frozen, CardStatus::Shipped], CardStatus::Blocked, [
            'decided_by' => $admin->id,
            'decision_reason' => $reason,
        ]);
        $this->audit->log('card.blocked', $card, ['reason' => $reason]);
        $card->user->notify(new CardNotification($card, 'blocked'));

        return $card;
    }

    public function freeze(Card $card): Card
    {
        $this->transition($card, [CardStatus::Active], CardStatus::Frozen, ['frozen_at' => now()]);
        $this->audit->log('card.frozen', $card);

        return $card;
    }

    public function unfreeze(Card $card): Card
    {
        $this->transition($card, [CardStatus::Frozen], CardStatus::Active, ['frozen_at' => null]);
        $this->audit->log('card.unfrozen', $card);

        return $card;
    }

    public function cancelRequest(Card $card): Card
    {
        $this->transition($card, [CardStatus::Requested], CardStatus::Cancelled);

        return $card;
    }

    /** Physical card arrived: the customer proves possession with the last 4 digits. */
    public function activate(Card $card, string $last4): Card
    {
        if ($card->status !== CardStatus::Shipped) {
            throw BankingException::invalidTransition($card->status->value, 'activated');
        }
        if (! hash_equals((string) $card->pan_last4, $last4)) {
            throw new BankingException('Those are not the last 4 digits of this card.', 'CARD_DIGITS_MISMATCH');
        }

        $this->transition($card, [CardStatus::Shipped], CardStatus::Active);
        $this->audit->log('card.activated', $card);

        return $card;
    }

    public function updateSettings(Card $card, array $settings): Card
    {
        if (! in_array($card->status, [CardStatus::Active, CardStatus::Frozen, CardStatus::Shipped], true)) {
            throw BankingException::invalidTransition($card->status->value, 'changed');
        }

        if (isset($settings['daily_limit_minor'])
            && $settings['daily_limit_minor'] > $this->settings->int('max_card_daily_limit_minor')) {
            throw BankingException::limitExceeded('The card limit cannot exceed '
                .number_format($this->settings->int('max_card_daily_limit_minor') / 100, 2, ',', '.').' EUR per day.');
        }

        $card->forceFill(array_intersect_key($settings, array_flip(['daily_limit_minor', 'online_payments', 'contactless'])))->save();
        $this->audit->log('card.settings_changed', $card, $settings);

        return $card;
    }

    /** Full card details. Caller must have verified a card_reveal step-up token. */
    public function reveal(Card $card): array
    {
        if (! in_array($card->status, [CardStatus::Active, CardStatus::Frozen], true)) {
            throw BankingException::forbidden('Card details are only available for active cards.', 'CARD_NOT_ACTIVE');
        }

        $this->audit->log('card.revealed', $card);

        return [
            'pan' => $card->pan_encrypted,
            'cvv' => $card->cvv_encrypted,
            'expiry_month' => $card->expiry_month,
            'expiry_year' => $card->expiry_year,
            'cardholder_name' => $card->cardholder_name,
        ];
    }

    /** 16-digit PAN: BIN + random account digits + Luhn check digit, unique via its fingerprint. */
    public function generatePan(): string
    {
        do {
            $body = config('banktech.card_bin');
            while (strlen($body) < 15) {
                $body .= random_int(0, 9);
            }
            $pan = $body.self::luhnCheckDigit($body);
        } while (Card::query()->where('pan_fingerprint', self::fingerprint($pan))->exists());

        return $pan;
    }

    public static function fingerprint(string $pan): string
    {
        return hash_hmac('sha256', $pan, (string) config('app.key'));
    }

    public static function luhnCheckDigit(string $digits): int
    {
        $sum = 0;
        $double = true; // the check digit will be appended, so the rightmost body digit is doubled
        for ($i = strlen($digits) - 1; $i >= 0; $i--) {
            $d = (int) $digits[$i];
            if ($double) {
                $d *= 2;
                if ($d > 9) {
                    $d -= 9;
                }
            }
            $sum += $d;
            $double = ! $double;
        }

        return (10 - $sum % 10) % 10;
    }

    public static function luhnValid(string $number): bool
    {
        return strlen($number) > 1
            && self::luhnCheckDigit(substr($number, 0, -1)) === (int) substr($number, -1);
    }

    private function transition(Card $card, array $from, CardStatus $to, array $extra = []): void
    {
        DB::transaction(function () use ($card, $from, $to, $extra) {
            $locked = Card::query()->lockForUpdate()->findOrFail($card->id);
            if (! in_array($locked->status, $from, true)) {
                throw BankingException::invalidTransition($locked->status->value, $to->value);
            }
            $locked->forceFill(['status' => $to] + $extra)->save();
            $card->setRawAttributes($locked->getAttributes(), true);
        });
    }

    private function embossName(User $user): string
    {
        $name = strtoupper(\Illuminate\Support\Str::ascii($user->name));

        return mb_substr(preg_replace('/[^A-Z \-]/', '', $name), 0, 26);
    }
}
