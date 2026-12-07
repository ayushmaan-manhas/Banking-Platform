<?php

namespace App\Services\Banking;

use App\Enums\TransactionStatus;
use App\Enums\TransactionType;
use App\Exceptions\BankingException;
use App\Models\Account;
use App\Models\Payee;
use App\Models\Transaction;
use App\Models\User;
use App\Notifications\TransactionNotification;
use App\Services\AuditLogger;
use App\Services\Auth\ActionTokenService;
use App\Services\SettingsService;
use App\Support\Reference;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Payment lifecycle.
 *
 *  create()  pending + HOLD on (amount + fee)         or settles at once if under the
 *                                                       auto-approval threshold
 *  approve() release hold, post the journal            -> completed
 *  reject()  release hold                              -> rejected  (admin decision)
 *  cancel()  release hold                              -> cancelled (customer or admin)
 *  reverse() post the mirror-image journal             -> reversed  (admin, completed only)
 *  deposit() credit a customer from outside the bank   -> completed
 *
 * Every write runs in one DB transaction with row locks (SELECT ... FOR UPDATE),
 * retried up to 3 times on deadlock. Notifications are sent after commit.
 */
class PaymentService
{
    public function __construct(
        private readonly LedgerService $ledger,
        private readonly FeeService $fees,
        private readonly SettingsService $settings,
        private readonly AuditLogger $audit,
        private readonly ActionTokenService $actionTokens,
    ) {}

    /** Everything the review screen shows, computed exactly as create() will. */
    public function quote(User $user, array $data): array
    {
        $ctx = $this->resolve($user, $data);

        return [
            'type' => $ctx['type']->value,
            'type_label' => $ctx['type']->label(),
            'amount_minor' => $ctx['amount'],
            'fee_minor' => $ctx['fee'],
            'total_minor' => $ctx['amount'] + $ctx['fee'],
            'currency' => 'EUR',
            'available_minor' => $ctx['account']->available_minor,
            'available_after_minor' => $ctx['account']->available_minor - $ctx['amount'] - $ctx['fee'],
            'sufficient_funds' => $ctx['account']->available_minor >= $ctx['amount'] + $ctx['fee'],
            'requires_review' => ! $ctx['auto'],
            'requires_document' => $ctx['requires_document'],
            'document_threshold_minor' => $this->settings->int('document_required_over_minor'),
            'arrival' => $ctx['auto'] ? 'Instantly' : 'After review, '.lcfirst($ctx['type']->arrival()),
            'recipient' => [
                'name' => $ctx['recipient_name'],
                'iban' => $ctx['recipient_iban'],
                'account_number' => $ctx['payee']?->account_number,
                'bic' => $ctx['payee']?->bic,
                'country' => $ctx['payee']?->country ?? 'DE',
            ],
        ];
    }

    /**
     * @return array{0: Transaction, 1: bool} [transaction, replayed]
     */
    public function create(User $user, array $data, ?UploadedFile $document, string $idempotencyKey, object $actionClaims): array
    {
        $hash = hash('sha256', json_encode([
            $data['account_id'], $data['payee_id'] ?? null, $data['to_account_id'] ?? null, $data['type'],
            (int) $data['amount_minor'], $data['description'] ?? null, $data['purpose'] ?? null,
        ]));

        // Idempotency fast path: a retry (timeout, double tap, flaky mobile network)
        // gets the original result back instead of paying twice.
        if ($replay = $this->findReplay($user, $idempotencyKey, $hash)) {
            return [$replay, true];
        }

        $documentPath = $document?->store("payments/{$user->id}", 'local');

        try {
            $transaction = DB::transaction(function () use ($user, $data, $idempotencyKey, $hash, $documentPath, $actionClaims) {
                $ctx = $this->resolve($user, $data);

                if ($ctx['requires_document'] && ! $documentPath) {
                    throw new BankingException(
                        'A supporting document (invoice, contract ...) is required for payments of '
                        .number_format($this->settings->int('document_required_over_minor') / 100, 2, ',', '.').' EUR or more.',
                        'DOCUMENT_REQUIRED',
                    );
                }

                // Burn the PIN confirmation inside this transaction: if anything below
                // fails, the burn is rolled back with everything else.
                $this->actionTokens->consume($actionClaims);

                $locked = $this->ledger->lockAccounts($this->accountsFor($ctx['type'], $ctx['account']->id, $ctx['recipient_account']?->id));
                $source = $locked[$ctx['account']->id];

                if (! $source->isActive()) {
                    throw BankingException::accountNotActive();
                }

                $this->assertDailyLimit($user, $ctx['amount']);

                $transaction = Transaction::create([
                    'reference' => Reference::make('BT'),
                    'account_id' => $source->id,
                    'user_id' => $user->id,
                    'type' => $ctx['type'],
                    'direction' => Transaction::DIRECTION_OUT,
                    'status' => TransactionStatus::Pending,
                    'amount_minor' => $ctx['amount'],
                    'fee_minor' => $ctx['fee'],
                    'currency' => 'EUR',
                    'payee_id' => $ctx['payee']?->id,
                    'counterparty_name' => $ctx['recipient_name'],
                    'counterparty_iban' => $ctx['recipient_iban'],
                    'counterparty_account_number' => $ctx['payee']?->account_number,
                    'counterparty_bic' => $ctx['payee']?->bic ?? ($ctx['recipient_account'] ? config('banktech.bic') : null),
                    'counterparty_country' => $ctx['payee']?->country ?? config('banktech.country'),
                    'counterparty_account_id' => $ctx['recipient_account']?->id,
                    'description' => $data['description'] ?? null,
                    'purpose' => $data['purpose'] ?? null,
                    'end_to_end_id' => $ctx['type'] === TransactionType::InternalTransfer ? null : Reference::endToEnd(),
                    'idempotency_key' => $idempotencyKey,
                    'request_hash' => $hash,
                    'document_path' => $documentPath,
                    'initiated_via' => 'customer',
                    'initiated_by' => $user->id,
                ]);

                if ($ctx['auto']) {
                    $this->settle($transaction, $locked);
                } else {
                    $this->ledger->hold($source, $ctx['amount'] + $ctx['fee']);
                }

                return $transaction;
            }, 3);
        } catch (UniqueConstraintViolationException $e) {
            // Two identical requests raced past the fast path; the loser returns the winner.
            if ($documentPath) {
                Storage::disk('local')->delete($documentPath);
            }
            if ($replay = $this->findReplay($user, $idempotencyKey, $hash)) {
                return [$replay, true];
            }
            throw $e;
        } catch (Throwable $e) {
            if ($documentPath) {
                Storage::disk('local')->delete($documentPath);
            }
            throw $e;
        }

        $this->audit->log('transaction.created', $transaction, [
            'reference' => $transaction->reference,
            'amount_minor' => $transaction->amount_minor,
            'status' => $transaction->status->value,
        ]);
        $this->notifySettled($transaction);

        return [$transaction->fresh(), false];
    }

    public function approve(Transaction $transaction, User $admin, ?string $note = null): Transaction
    {
        $transaction = DB::transaction(function () use ($transaction, $admin, $note) {
            // Lock the transaction row first: two admins clicking "approve" at the same
            // moment are serialised and the second one sees status = completed.
            $tx = Transaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $this->assertTransition($tx, TransactionStatus::Completed, 'approved');

            $locked = $this->ledger->lockAccounts($this->accountsFor($tx->type, $tx->account_id, $tx->counterparty_account_id));
            $this->ledger->release($locked[$tx->account_id], $tx->amount_minor + $tx->fee_minor);
            $this->settle($tx, $locked);

            $tx->forceFill(['decided_by' => $admin->id, 'decided_at' => now(), 'decision_reason' => $note])->save();

            return $tx;
        }, 3);

        $this->audit->log('transaction.approved', $transaction, ['reference' => $transaction->reference, 'note' => $note]);
        $this->notifySettled($transaction);

        return $transaction;
    }

    public function reject(Transaction $transaction, User $admin, string $reason): Transaction
    {
        return $this->close($transaction, $admin, TransactionStatus::Rejected, $reason);
    }

    public function cancel(Transaction $transaction, User $actor, ?string $reason = null): Transaction
    {
        return $this->close($transaction, $actor, TransactionStatus::Cancelled, $reason);
    }

    /**
     * Undo a completed payment with a compensating journal (the original entries
     * stay untouched: the ledger is append-only).
     */
    public function reverse(Transaction $transaction, User $admin, string $reason): Transaction
    {
        // Internal transfers are reversed from the sender's ("out") leg.
        if ($transaction->type === TransactionType::InternalTransfer && $transaction->direction === Transaction::DIRECTION_IN) {
            $transaction = $transaction->linkedTransaction ?? $transaction;
        }

        $tx = DB::transaction(function () use ($transaction, $admin, $reason) {
            $tx = Transaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $this->assertTransition($tx, TransactionStatus::Reversed, 'reversed');

            if ($tx->type === TransactionType::Deposit) {
                $locked = $this->ledger->lockAccounts([$tx->account_id, $this->systemId('incoming_settlement')]);
                $this->ledger->post([
                    [$locked[$tx->account_id], -$tx->amount_minor, 'reversal', "Reversal {$tx->reference}"],
                    [$locked[$this->systemId('incoming_settlement')], $tx->amount_minor, 'reversal', "Reversal {$tx->reference}"],
                ], $tx);
            } else {
                $locked = $this->ledger->lockAccounts($this->accountsFor($tx->type, $tx->account_id, $tx->counterparty_account_id));
                $destination = $tx->type === TransactionType::InternalTransfer
                    ? $locked[$tx->counterparty_account_id]
                    : $locked[$this->systemId($tx->type->settlementAccount())];

                if (! $destination->isSystem() && $destination->available_minor < $tx->amount_minor) {
                    throw new BankingException('The recipient no longer has enough funds to reverse this transfer.', 'RECIPIENT_INSUFFICIENT_FUNDS');
                }

                $memo = "Reversal {$tx->reference}";
                $this->ledger->post([
                    [$locked[$tx->account_id], $tx->amount_minor + $tx->fee_minor, 'reversal', $memo],
                    [$destination, -$tx->amount_minor, 'reversal', $memo, $tx->linked_transaction_id ?? $tx->id],
                    [$locked[$this->systemId('fee_revenue')], -$tx->fee_minor, 'reversal', $memo],
                ], $tx);

                if ($tx->linked_transaction_id) {
                    Transaction::query()->whereKey($tx->linked_transaction_id)->update(['status' => TransactionStatus::Reversed->value]);
                }
            }

            $tx->forceFill([
                'status' => TransactionStatus::Reversed,
                'decided_by' => $admin->id,
                'decided_at' => now(),
                'decision_reason' => $reason,
            ])->save();

            return $tx;
        }, 3);

        $this->audit->log('transaction.reversed', $tx, ['reference' => $tx->reference, 'reason' => $reason]);
        $tx->user?->notify(new TransactionNotification($tx, 'reversed'));
        if ($tx->linkedTransaction?->user) {
            $tx->linkedTransaction->user->notify(new TransactionNotification($tx->linkedTransaction, 'reversed'));
        }

        return $tx;
    }

    /** Admin books incoming money (simulates an external SEPA credit arriving). */
    public function deposit(Account $account, int $amountMinor, array $data, User $admin): Transaction
    {
        $tx = DB::transaction(function () use ($account, $amountMinor, $data, $admin) {
            $incoming = $this->systemId('incoming_settlement');
            $locked = $this->ledger->lockAccounts([$account->id, $incoming]);
            $target = $locked[$account->id];

            if ($target->isSystem() || $target->status === Account::STATUS_CLOSED) {
                throw BankingException::accountNotActive();
            }

            $tx = Transaction::create([
                'reference' => Reference::make('BT'),
                'account_id' => $target->id,
                'user_id' => $target->user_id,
                'type' => TransactionType::Deposit,
                'direction' => Transaction::DIRECTION_IN,
                'status' => TransactionStatus::Completed,
                'amount_minor' => $amountMinor,
                'fee_minor' => 0,
                'currency' => 'EUR',
                'counterparty_name' => $data['sender_name'] ?? 'External deposit',
                'counterparty_iban' => $data['sender_iban'] ?? null,
                'description' => $data['description'] ?? null,
                'end_to_end_id' => Reference::endToEnd(),
                'initiated_via' => 'admin',
                'initiated_by' => $admin->id,
                'decided_by' => $admin->id,
                'decided_at' => now(),
                'completed_at' => now(),
            ]);

            $this->ledger->post([
                [$locked[$incoming], -$amountMinor, 'deposit', $tx->reference],
                [$target, $amountMinor, 'deposit', $tx->reference],
            ], $tx);

            return $tx;
        }, 3);

        $this->audit->log('transaction.deposit', $tx, ['reference' => $tx->reference, 'amount_minor' => $amountMinor]);
        $tx->user?->notify(new TransactionNotification($tx, 'deposit'));

        return $tx;
    }

    // ------------------------------------------------------------------ internals

    /**
     * Validates the payment and resolves everything about it. Throws a
     * BankingException with a stable code for every business-rule failure.
     */
    private function resolve(User $user, array $data): array
    {
        // Scoped to the user: another customer's account id gives 404, not 403,
        // so ids cannot even be probed for existence.
        $account = $user->accounts()->customer()->findOrFail($data['account_id']);
        if (! $account->isActive()) {
            throw BankingException::accountNotActive();
        }

        $type = TransactionType::from($data['type']);
        $amount = (int) $data['amount_minor'];
        $payee = null;
        $recipientAccount = null;

        if (! empty($data['to_account_id'])) {
            // Between the customer's own accounts.
            $recipientAccount = $user->accounts()->customer()->findOrFail($data['to_account_id']);
            if ($recipientAccount->id === $account->id) {
                throw new BankingException('Choose two different accounts.', 'SAME_ACCOUNT');
            }
            if ($type !== TransactionType::InternalTransfer) {
                throw new BankingException('Transfers between your own accounts are internal transfers.', 'TYPE_NOT_ALLOWED');
            }
            $recipientName = $user->display_name;
        } else {
            $payee = $user->payees()->findOrFail($data['payee_id']);
            if ($payee->status !== Payee::STATUS_ACTIVE) {
                throw new BankingException('This payee has not been approved yet.', 'PAYEE_NOT_ACTIVE');
            }

            if ($payee->isInternal()) {
                if ($type !== TransactionType::InternalTransfer) {
                    throw new BankingException('This payee banks with BankTech: use an instant BankTech transfer.', 'TYPE_NOT_ALLOWED');
                }
                $recipientAccount = Account::query()->find($payee->internal_account_id);
            } elseif ($type === TransactionType::InternalTransfer) {
                throw new BankingException('This payee is not a BankTech customer.', 'TYPE_NOT_ALLOWED');
            } elseif (in_array($type, [TransactionType::Sepa, TransactionType::SepaInstant], true) && ! $payee->isSepa()) {
                throw new BankingException('SEPA only reaches the SEPA zone. Use an international (SWIFT) payment.', 'TYPE_NOT_ALLOWED');
            } elseif ($type === TransactionType::Swift && ! $payee->bic) {
                throw new BankingException('International payments need the payee\'s BIC / SWIFT code.', 'BIC_REQUIRED');
            }

            $recipientName = $payee->name;
        }

        if ($recipientAccount && ! $recipientAccount->isActive()) {
            throw new BankingException('The recipient account cannot receive payments right now.', 'RECIPIENT_NOT_ACTIVE');
        }

        if ($type === TransactionType::SepaInstant && $amount > $this->settings->int('sepa_instant_max_minor')) {
            throw BankingException::limitExceeded('SEPA Instant is limited to '
                .number_format($this->settings->int('sepa_instant_max_minor') / 100, 2, ',', '.').' EUR per payment.');
        }

        if ($type === TransactionType::Swift && empty($data['purpose'])) {
            throw new BankingException('International payments need a purpose.', 'PURPOSE_REQUIRED');
        }

        $ownTransfer = $recipientAccount && $recipientAccount->user_id === $user->id;

        $auto = $ownTransfer
            || ($type === TransactionType::InternalTransfer && $amount <= $this->settings->int('auto_approve_internal_max_minor'))
            || ($type === TransactionType::SepaInstant && $amount <= $this->settings->int('auto_approve_instant_max_minor'));

        return [
            'account' => $account,
            'type' => $type,
            'amount' => $amount,
            'fee' => $ownTransfer ? 0 : $this->fees->calculate($type, $amount),
            'payee' => $payee,
            'recipient_account' => $recipientAccount,
            'recipient_name' => $recipientName,
            'recipient_iban' => $recipientAccount?->iban ?? $payee?->iban,
            'auto' => $auto,
            'requires_document' => ! $ownTransfer && $type !== TransactionType::InternalTransfer
                && $amount >= $this->settings->int('document_required_over_minor'),
        ];
    }

    /** Books a pending payment: debit sender (amount + fee), credit destination and fee revenue. */
    private function settle(Transaction $tx, Collection $locked): void
    {
        $source = $locked[$tx->account_id];
        $feeAccount = $locked[$this->systemId('fee_revenue')];
        $memo = $tx->reference;

        if ($tx->type === TransactionType::InternalTransfer) {
            $destination = $locked[$tx->counterparty_account_id];
            if (! $destination->isActive()) {
                throw new BankingException('The recipient account cannot receive payments right now.', 'RECIPIENT_NOT_ACTIVE');
            }

            // The recipient gets their own "in" transaction, linked to the sender's.
            $incoming = Transaction::create([
                'reference' => Reference::make('BT'),
                'account_id' => $destination->id,
                'user_id' => $destination->user_id,
                'type' => TransactionType::InternalTransfer,
                'direction' => Transaction::DIRECTION_IN,
                'status' => TransactionStatus::Completed,
                'amount_minor' => $tx->amount_minor,
                'fee_minor' => 0,
                'currency' => 'EUR',
                'counterparty_name' => $source->user?->display_name ?? $source->name,
                'counterparty_iban' => $source->iban,
                'counterparty_bic' => config('banktech.bic'),
                'counterparty_country' => config('banktech.country'),
                'counterparty_account_id' => $source->id,
                'description' => $tx->description,
                'linked_transaction_id' => $tx->id,
                'initiated_via' => $tx->initiated_via,
                'initiated_by' => $tx->initiated_by,
                'completed_at' => now(),
            ]);

            $this->ledger->post([
                [$source, -($tx->amount_minor + $tx->fee_minor), 'payment', $memo],
                [$destination, $tx->amount_minor, 'transfer_in', $memo, $incoming->id],
                [$feeAccount, $tx->fee_minor, 'fee', $memo],
            ], $tx);

            $tx->linked_transaction_id = $incoming->id;
        } else {
            $this->ledger->post([
                [$source, -($tx->amount_minor + $tx->fee_minor), 'payment', $memo],
                [$locked[$this->systemId($tx->type->settlementAccount())], $tx->amount_minor, 'settlement', $memo],
                [$feeAccount, $tx->fee_minor, 'fee', $memo],
            ], $tx);
        }

        $tx->status = TransactionStatus::Completed;
        $tx->completed_at = now();
        $tx->save();
    }

    private function close(Transaction $transaction, User $actor, TransactionStatus $status, ?string $reason): Transaction
    {
        $tx = DB::transaction(function () use ($transaction, $actor, $status, $reason) {
            $tx = Transaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $this->assertTransition($tx, $status, $status->value);

            $locked = $this->ledger->lockAccounts([$tx->account_id]);
            $this->ledger->release($locked[$tx->account_id], $tx->amount_minor + $tx->fee_minor);

            $tx->forceFill([
                'status' => $status,
                'decided_by' => $actor->id,
                'decided_at' => now(),
                'decision_reason' => $reason,
            ])->save();

            return $tx;
        }, 3);

        $this->audit->log("transaction.{$status->value}", $tx, ['reference' => $tx->reference, 'reason' => $reason]);

        // A customer cancelling their own payment does not need to be told about it.
        if ($actor->id !== $tx->user_id) {
            $tx->user?->notify(new TransactionNotification($tx, $status->value));
        }

        return $tx;
    }

    private function assertTransition(Transaction $tx, TransactionStatus $next, string $verb): void
    {
        if (! $tx->status->canTransitionTo($next)) {
            throw BankingException::invalidTransition($tx->status->value, $verb);
        }
    }

    private function assertDailyLimit(User $user, int $amount): void
    {
        $limit = $this->settings->int('daily_outgoing_limit_minor');

        $today = (int) Transaction::query()
            ->where('user_id', $user->id)
            ->where('direction', Transaction::DIRECTION_OUT)
            ->whereIn('status', [TransactionStatus::Pending->value, TransactionStatus::Completed->value])
            ->where('created_at', '>=', now()->startOfDay())
            ->sum('amount_minor');

        if ($today + $amount > $limit) {
            throw BankingException::limitExceeded('This payment would exceed your daily limit of '
                .number_format($limit / 100, 2, ',', '.').' EUR.');
        }
    }

    /** @return array<int, string|null> */
    private function accountsFor(TransactionType $type, string $sourceId, ?string $recipientId): array
    {
        return [
            $sourceId,
            $type === TransactionType::InternalTransfer ? $recipientId : $this->systemId($type->settlementAccount()),
            $this->systemId('fee_revenue'),
        ];
    }

    /** @var array<string, string> */
    private array $systemIds = [];

    private function systemId(string $code): string
    {
        return $this->systemIds[$code] ??= Account::system($code)->id;
    }

    private function findReplay(User $user, string $key, string $hash): ?Transaction
    {
        $existing = Transaction::query()->where('user_id', $user->id)->where('idempotency_key', $key)->first();

        if ($existing && $existing->request_hash !== $hash) {
            throw new BankingException(
                'This Idempotency-Key was already used for a different payment.',
                'IDEMPOTENCY_KEY_REUSED',
                422,
            );
        }

        return $existing;
    }

    private function notifySettled(Transaction $tx): void
    {
        if ($tx->status !== TransactionStatus::Completed) {
            return;
        }

        $tx->user?->notify(new TransactionNotification($tx, 'completed'));

        $incoming = $tx->linked_transaction_id ? Transaction::query()->find($tx->linked_transaction_id) : null;
        if ($incoming && $incoming->user_id !== $tx->user_id) {
            $incoming->user?->notify(new TransactionNotification($incoming, 'received'));
        }
    }
}
