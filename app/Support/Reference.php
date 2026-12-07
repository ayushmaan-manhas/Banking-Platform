<?php

namespace App\Support;

final class Reference
{
    // Crockford base32: no I, L, O, U, so references read out on the phone are unambiguous.
    private const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

    /** e.g. make('BT', 10) => "BT-7K3M9Q2XAB". Uniqueness is enforced by a DB unique index. */
    public static function make(string $prefix, int $length = 10): string
    {
        $out = '';
        for ($i = 0; $i < $length; $i++) {
            $out .= self::ALPHABET[random_int(0, 31)];
        }

        return "{$prefix}-{$out}";
    }

    /** SEPA end-to-end id: max 35 characters, A-Z 0-9. */
    public static function endToEnd(): string
    {
        return 'E2E'.substr(str_replace('-', '', self::make('', 30)), 0, 32);
    }
}
