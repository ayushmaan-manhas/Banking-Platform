<?php

namespace App\Services\Banking;

use App\Exceptions\BankingException;
use App\Models\Account;
use App\Models\Payee;
use App\Models\User;
use App\Notifications\SimpleNotification;
use App\Services\AuditLogger;
use App\Services\Auth\ActionTokenService;
use App\Services\SettingsService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class PayeeService
{
    public function __construct(
        private readonly IbanService $iban,
        private readonly SettingsService $settings,
        private readonly AuditLogger $audit,
        private readonly ActionTokenService $actionTokens,
    ) {}

    public function create(User $user, array $data, object $actionClaims): Payee
    {
        $iban = ! empty($data['iban']) ? $this->iban->normalize($data['iban']) : null;
        $internal = $iban ? Account::query()->customer()->where('iban', $iban)->first() : null;

        if ($internal && $internal->user_id === $user->id) {
            throw new BankingException('That is your own account: choose it under "My accounts" when sending money.', 'OWN_ACCOUNT');
        }

        // Payees are an anti-fraud control (account takeover => attacker adds their own
        // IBAN). New payees are reviewed by an admin unless auto-approval is switched on.
        $autoApprove = $this->settings->bool('payees_auto_approve');

        try {
            $payee = DB::transaction(function () use ($user, $data, $iban, $internal, $autoApprove, $actionClaims) {
                $this->actionTokens->consume($actionClaims);

                return $user->payees()->create([
                    'type' => $data['type'],
                    'name' => $data['name'],
                    'nickname' => $data['nickname'] ?? null,
                    'iban' => $iban,
                    'account_number' => $iban ? null : ($data['account_number'] ?? null),
                    'bic' => ! empty($data['bic']) ? strtoupper($data['bic']) : ($internal ? config('banktech.bic') : null),
                    'country' => $iban ? substr($iban, 0, 2) : strtoupper($data['country']),
                    'email' => $data['email'] ?? null,
                    'internal_account_id' => $internal?->id,
                    'status' => $autoApprove ? Payee::STATUS_ACTIVE : Payee::STATUS_PENDING,
                    'reviewed_at' => $autoApprove ? now() : null,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            throw BankingException::conflict('You already have a payee with this IBAN.', 'PAYEE_EXISTS');
        }

        $this->audit->log('payee.created', $payee, ['status' => $payee->status, 'internal' => (bool) $internal]);

        return $payee;
    }

    public function approve(Payee $payee, User $admin): Payee
    {
        $this->decide($payee, $admin, Payee::STATUS_ACTIVE, null);
        $payee->user->notify(new SimpleNotification(
            'payee', 'Payee approved', "You can now send money to {$payee->name}.", 'success', '/app/send?payee='.$payee->id,
        ));

        return $payee;
    }

    public function reject(Payee $payee, User $admin, string $reason): Payee
    {
        $this->decide($payee, $admin, Payee::STATUS_REJECTED, $reason);
        $payee->user->notify(new SimpleNotification(
            'payee', 'Payee not approved', "{$payee->name} was not approved: {$reason}", 'danger', '/app/payees',
        ));

        return $payee;
    }

    private function decide(Payee $payee, User $admin, string $status, ?string $reason): void
    {
        DB::transaction(function () use ($payee, $admin, $status, $reason) {
            $locked = Payee::query()->lockForUpdate()->findOrFail($payee->id);
            if ($locked->status !== Payee::STATUS_PENDING) {
                throw BankingException::invalidTransition($locked->status, $status === Payee::STATUS_ACTIVE ? 'approved' : 'rejected');
            }
            $locked->forceFill([
                'status' => $status,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'rejection_reason' => $reason,
            ])->save();
            $payee->setRawAttributes($locked->getAttributes(), true);
        });

        $this->audit->log($status === Payee::STATUS_ACTIVE ? 'payee.approved' : 'payee.rejected', $payee, ['reason' => $reason]);
    }
}
