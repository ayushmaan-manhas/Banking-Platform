<?php

namespace App\Services;

use App\Exceptions\BankingException;
use App\Models\Account;
use App\Models\RegistrationRequest;
use App\Models\User;
use App\Notifications\AdminAlert;
use App\Notifications\Registration\RegistrationApproved;
use App\Notifications\Registration\RegistrationDeclined;
use App\Notifications\Registration\RegistrationReceived;
use App\Services\Banking\CardService;
use App\Services\Banking\IbanService;
use App\Support\Reference;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Onboarding (KYC): guest applies -> admin reviews the ID document -> approve
 * (user + IBAN account + optional card, email sent) or decline (request and
 * documents deleted: GDPR data minimisation, nothing kept "just in case").
 */
class RegistrationService
{
    public function __construct(
        private readonly IbanService $iban,
        private readonly CardService $cards,
        private readonly AuditLogger $audit,
    ) {}

    public function submit(array $data, UploadedFile $document, Request $request): RegistrationRequest
    {
        $id = (string) Str::ulid();
        // Private disk (storage/app/private): never reachable by URL, only through an
        // authorised admin endpoint.
        $path = $document->storeAs("registrations/{$id}", 'id-document.'.$document->extension(), 'local');

        $registration = RegistrationRequest::create([
            'id' => $id,
            'reference' => Reference::make('REG', 8),
            'type' => $data['type'],
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'email' => Str::lower($data['email']),
            'phone' => $data['phone'],
            'date_of_birth' => $data['date_of_birth'],
            'nationality' => strtoupper($data['nationality']),
            'street' => $data['street'],
            'postal_code' => $data['postal_code'],
            'city' => $data['city'],
            'country' => strtoupper($data['country']),
            'business_name' => $data['business_name'] ?? null,
            'registration_number' => $data['registration_number'] ?? null,
            'vat_number' => $data['vat_number'] ?? null,
            'id_document_type' => $data['id_document_type'],
            'id_document_number' => $data['id_document_number'],
            'id_document_path' => $path,
            'id_document_mime' => $document->getMimeType(),
            // The applicant's chosen password is hashed immediately; plain text never
            // touches the database, the logs or the email.
            'password_hash' => Hash::make($data['password']),
            'status' => RegistrationRequest::STATUS_PENDING,
            'ip_address' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
        ]);

        Notification::route('mail', $registration->email)
            ->notify(new RegistrationReceived($registration->first_name, $registration->reference));
        AdminAlert::send('registration', 'New account application', "{$registration->name} applied ({$registration->reference}).", '/admin/registrations');

        return $registration;
    }

    public function approve(RegistrationRequest $registration, User $admin, bool $issueVirtualCard): User
    {
        [$user, $account] = DB::transaction(function () use ($registration, $admin) {
            $locked = RegistrationRequest::query()->lockForUpdate()->findOrFail($registration->id);
            if ($locked->status !== RegistrationRequest::STATUS_PENDING) {
                throw BankingException::conflict('This application was already processed.', 'ALREADY_PROCESSED');
            }
            if (User::query()->where('email', $locked->email)->exists()) {
                throw BankingException::conflict('A customer with this email already exists.', 'EMAIL_TAKEN');
            }

            $user = new User;
            $user->forceFill([
                'role' => User::ROLE_CUSTOMER,
                'status' => User::STATUS_ACTIVE,
                'type' => $locked->type,
                'first_name' => $locked->first_name,
                'last_name' => $locked->last_name,
                'business_name' => $locked->business_name,
                'email' => $locked->email,
                'phone' => $locked->phone,
                'date_of_birth' => $locked->date_of_birth,
                'nationality' => $locked->nationality,
                'street' => $locked->street,
                'postal_code' => $locked->postal_code,
                'city' => $locked->city,
                'country' => $locked->country,
                'registration_number' => $locked->registration_number,
                'vat_number' => $locked->vat_number,
                'password' => $locked->password_hash, // already a bcrypt hash: the "hashed" cast keeps it
                'email_verified_at' => now(),
            ])->save();

            $account = $this->openAccount($user, $admin, $locked->type === 'business' ? 'Business account' : 'Main account');

            $locked->forceFill([
                'status' => RegistrationRequest::STATUS_APPROVED,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'user_id' => $user->id,
                'password_hash' => '', // no longer needed once the user exists
            ])->save();

            return [$user, $account];
        });

        if ($issueVirtualCard) {
            $card = $this->cards->request($user, $account, 'virtual', 'aurora');
            $this->cards->issue($card, $admin);
        }

        $this->audit->log('registration.approved', $registration, ['reference' => $registration->reference, 'user_id' => $user->id]);
        $user->notify(new RegistrationApproved($user, $account));

        return $user;
    }

    /** Declining deletes the application and its ID document. */
    public function decline(RegistrationRequest $registration, User $admin, ?string $reason): void
    {
        if ($registration->status !== RegistrationRequest::STATUS_PENDING) {
            throw BankingException::conflict('Only pending applications can be declined.', 'ALREADY_PROCESSED');
        }

        $email = $registration->email;
        $name = $registration->first_name;
        $reference = $registration->reference;

        $registration->delete();
        Storage::disk('local')->deleteDirectory("registrations/{$registration->id}");

        // The audit entry keeps the reference and the reason, not the personal data.
        $this->audit->log('registration.declined', $registration, ['reference' => $reference, 'reason' => $reason]);
        Notification::route('mail', $email)->notify(new RegistrationDeclined($name, $reference, $reason));
    }

    public function openAccount(User $user, User $admin, string $name): Account
    {
        $account = new Account;
        $account->forceFill([
            'user_id' => $user->id,
            'kind' => Account::KIND_CUSTOMER,
            'name' => $name,
            'iban' => $this->iban->generateUnique(),
            'bic' => config('banktech.bic'),
            'currency' => 'EUR',
            'status' => Account::STATUS_ACTIVE,
            'opened_by' => $admin->id,
        ])->save();

        $this->audit->log('account.opened', $account, ['iban' => $account->iban, 'user_id' => $user->id], $admin->id);

        return $account;
    }
}
