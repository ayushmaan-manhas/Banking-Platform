<?php

namespace App\Http\Requests;

use App\Enums\TransactionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;

/** Shared by POST /payments/quote and POST /payments. */
class PaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $types = array_map(fn (TransactionType $t) => $t->value, TransactionType::outgoing());

        return [
            'account_id' => ['required', 'string', 'size:26'],
            'payee_id' => ['required_without:to_account_id', 'nullable', 'string', 'size:26'],
            'to_account_id' => ['required_without:payee_id', 'nullable', 'string', 'size:26'],
            'type' => ['required', Rule::in($types)],
            // Integer cents: 0.01 EUR .. 1,000,000 EUR. The client converts "12,50" to 1250.
            'amount_minor' => ['required', 'integer', 'min:1', 'max:100000000'],
            // SEPA remittance information is limited to 140 characters.
            'description' => ['nullable', 'string', 'max:140', 'regex:/^[\pL\pN \/\-?:().,\'+]*$/u'],
            'purpose' => ['nullable', Rule::in(array_keys(config('banktech.swift_purposes')))],
            'document' => ['nullable', File::types(['pdf', 'jpg', 'jpeg', 'png'])->max(5 * 1024)],
        ];
    }

    public function messages(): array
    {
        return [
            'description.regex' => 'Use letters, digits, spaces and / - ? : ( ) . , \' + only (SEPA character set).',
            'amount_minor.max' => 'The maximum single payment is 1,000,000 EUR.',
        ];
    }
}
