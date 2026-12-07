<?php

namespace App\Http\Requests;

use App\Models\RegistrationRequest;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Validator;

class StoreRegistrationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => strtolower(trim((string) $this->input('email'))),
            'phone' => preg_replace('/[^\d+]/', '', (string) $this->input('phone')),
            'id_document_number' => strtoupper(preg_replace('/[\s\-]/', '', (string) $this->input('id_document_number'))),
        ]);
    }

    public function rules(): array
    {
        $sepa = array_keys(array_filter(config('countries'), fn ($c) => $c[1]));
        $business = $this->input('type') === 'business';

        return [
            'type' => ['required', Rule::in(['individual', 'business'])],
            'first_name' => ['required', 'string', 'max:80'],
            'last_name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email:rfc', 'max:255', Rule::unique(User::class, 'email')],
            'phone' => ['required', 'regex:/^\+[1-9]\d{6,14}$/'], // E.164
            'date_of_birth' => ['required', 'date', 'before_or_equal:'.now()->subYears(18)->toDateString(), 'after:1900-01-01'],
            'nationality' => ['required', Rule::in(array_keys(config('countries')))],
            'street' => ['required', 'string', 'max:160'],
            'postal_code' => ['required', 'string', 'max:16'],
            'city' => ['required', 'string', 'max:80'],
            // BankTech serves European residents: residence must be in the SEPA zone.
            'country' => ['required', Rule::in($sepa)],
            'business_name' => [Rule::requiredIf($business), 'nullable', 'string', 'max:160'],
            'registration_number' => [Rule::requiredIf($business), 'nullable', 'string', 'max:40'],
            'vat_number' => ['nullable', 'string', 'max:20'],
            'id_document_type' => ['required', Rule::in(['passport', 'national_id', 'driving_licence', 'residence_permit'])],
            'id_document_number' => ['required', 'string', 'min:4', 'max:40', 'regex:/^[A-Z0-9<]+$/'],
            'id_document' => ['required', File::types(['jpg', 'jpeg', 'png', 'pdf'])->max(5 * 1024)],
            // No ->uncompromised(): that calls an external API and this project avoids
            // third-party dependencies at runtime.
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()->symbols()],
            'terms' => ['accepted'],
            'website' => ['prohibited'], // honeypot: real users never see this field
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $pending = RegistrationRequest::query()
                    ->where('email', $this->input('email'))
                    ->where('status', RegistrationRequest::STATUS_PENDING)
                    ->exists();

                if ($pending) {
                    $validator->errors()->add('email', 'An application with this email is already being reviewed.');
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'date_of_birth.before_or_equal' => 'You must be at least 18 years old.',
            'country.in' => 'BankTech currently serves residents of the SEPA zone (EU/EEA, CH, UK ...).',
            'phone.regex' => 'Use international format, e.g. +49 151 2345 6789.',
            'email.unique' => 'An account with this email already exists. Sign in instead.',
            'website.prohibited' => 'Something went wrong. Please try again.',
        ];
    }
}
