<?php

namespace App\Rules;

use App\Services\Banking\IbanService;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class ValidIban implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! app(IbanService::class)->isValid($value)) {
            $fail('This IBAN is not valid. Check the country code, length and digits.');
        }
    }
}
