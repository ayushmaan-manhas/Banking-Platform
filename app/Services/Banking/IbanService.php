<?php

namespace App\Services\Banking;

use App\Models\Account;

/**
 * ISO 13616 IBAN: CC + 2 check digits + BBAN.
 * Check digits use ISO 7064 MOD 97-10: move the first 4 chars to the end, turn
 * letters into numbers (A=10 ... Z=35); a valid IBAN leaves remainder 1.
 */
class IbanService
{
    public function normalize(string $iban): string
    {
        return strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $iban));
    }

    public function isValid(string $iban): bool
    {
        $iban = $this->normalize($iban);

        if (! preg_match('/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/', $iban)) {
            return false;
        }

        $length = config('countries.'.substr($iban, 0, 2))[2] ?? null;
        if ($length === null || strlen($iban) !== $length) {
            return false;
        }

        return $this->mod97(substr($iban, 4).substr($iban, 0, 4)) === 1;
    }

    /** German-format IBAN for a new BankTech account; uniqueness enforced by the DB. */
    public function generate(): string
    {
        $country = config('banktech.country');
        $bban = config('banktech.bank_code').str_pad((string) random_int(0, 9_999_999_999), 10, '0', STR_PAD_LEFT);

        $check = 98 - $this->mod97($bban.$country.'00');

        return $country.str_pad((string) $check, 2, '0', STR_PAD_LEFT).$bban;
    }

    public function generateUnique(): string
    {
        do {
            $iban = $this->generate();
        } while (Account::query()->where('iban', $iban)->exists());

        return $iban;
    }

    public function format(string $iban): string
    {
        return trim(chunk_split($this->normalize($iban), 4, ' '));
    }

    /** Piecewise mod 97: the number has ~30 digits, far beyond a 64-bit integer. */
    private function mod97(string $alphanumeric): int
    {
        $digits = '';
        foreach (str_split($alphanumeric) as $char) {
            $digits .= ctype_alpha($char) ? (string) (ord($char) - 55) : $char;
        }

        $remainder = 0;
        foreach (str_split($digits, 7) as $chunk) {
            $remainder = (int) ($remainder.$chunk) % 97;
        }

        return $remainder;
    }
}
