<?php

namespace App\Http\Requests;

use App\Rules\ValidIban;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePayeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'iban' => $this->filled('iban') ? strtoupper(preg_replace('/\s+/', '', (string) $this->input('iban'))) : null,
            'bic' => $this->filled('bic') ? strtoupper(trim((string) $this->input('bic'))) : null,
            'country' => $this->filled('country') ? strtoupper((string) $this->input('country')) : null,
        ]);
    }

    public function rules(): array
    {
        $country = $this->input('country');
        $info = config("countries.{$country}");
        $usesIban = $this->filled('iban') || ($info && $info[2] !== null);

        return [
            'type' => ['required', Rule::in(['individual', 'business'])],
            'name' => ['required', 'string', 'min:2', 'max:140'],
            'nickname' => ['nullable', 'string', 'max:60'],
            'country' => ['required_without:iban', 'nullable', Rule::in(array_keys(config('countries')))],
            'iban' => [Rule::requiredIf($usesIban && ! $this->filled('account_number')), 'nullable', new ValidIban],
            // Non-IBAN countries (US, JP, IN ...): local account number + BIC.
            'account_number' => [Rule::requiredIf(! $usesIban), 'nullable', 'string', 'regex:/^[A-Za-z0-9\-]{4,34}$/'],
            'bic' => [Rule::requiredIf(! $usesIban), 'nullable', 'regex:/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/'],
            'email' => ['nullable', 'email', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'bic.regex' => 'A BIC has 8 or 11 characters, e.g. DEUTDEFF or DEUTDEFF500.',
            'account_number.regex' => 'Use 4-34 letters or digits.',
        ];
    }
}
