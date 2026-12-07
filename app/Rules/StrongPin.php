<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** 6 digits, not trivially guessable (111111, 123456, 654321, the birth date ...). */
class StrongPin implements ValidationRule
{
    public function __construct(private readonly ?\DateTimeInterface $dateOfBirth = null) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $pin = (string) $value;

        if (! preg_match('/^\d{6}$/', $pin)) {
            $fail('The PIN must be exactly 6 digits.');

            return;
        }

        $weak = count(array_unique(str_split($pin))) === 1
            || str_contains('0123456789', $pin)
            || str_contains('9876543210', $pin);

        if ($this->dateOfBirth) {
            $weak = $weak || in_array($pin, [
                $this->dateOfBirth->format('dmy'),
                $this->dateOfBirth->format('ymd'),
                $this->dateOfBirth->format('mdy'),
            ], true);
        }

        if ($weak) {
            $fail('This PIN is too easy to guess. Avoid repeated or sequential digits and your birth date.');
        }
    }
}
