<?php

namespace App\Services\Banking;

use App\Exceptions\BankingException;
use App\Models\Account;
use App\Models\LedgerEntry;
use App\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

/**
 * Double-entry bookkeeping. The ONLY code that changes balance_minor / held_minor.
 *
 * Must run inside a DB transaction, on accounts already locked with lockAccounts().
 */
class LedgerService
{
    /**
     * SELECT ... FOR UPDATE on every account, always in ascending id order.
     *
     * Consistent lock ordering prevents deadlocks: if transfer A->B and transfer
     * B->A ran at once and each locked "its" sender first, each would wait forever
     * for the other's row. Sorting means both lock the same row first.
     *
     * @param  array<int, string|null>  $ids
     * @return Collection<string, Account> keyed by id
     */
    public function lockAccounts(array $ids): Collection
    {
        $this->assertInTransaction();

        $ids = collect($ids)->filter()->unique()->sort()->values();

        return Account::query()
            ->whereIn('id', $ids)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');
    }

    /**
     * Posts one journal: lines are [account, signed amount, entry_type, memo, ?transaction_id].
     * The amounts must sum to exactly zero, otherwise nothing is written. A line can
     * name its own transaction (the recipient's "in" leg of an internal transfer).
     *
     * @param  array<int, array{0: Account, 1: int, 2: string, 3?: string|null, 4?: string|null}>  $lines
     */
    public function post(array $lines, ?Transaction $transaction = null): string
    {
        $this->assertInTransaction();

        if (count($lines) < 2) {
            throw new LogicException('A journal needs at least two lines.');
        }
        if (array_sum(array_column($lines, 1)) !== 0) {
            throw new LogicException('Unbalanced journal: debits and credits must sum to zero.');
        }

        $journalId = (string) Str::ulid();

        foreach ($lines as $line) {
            [$account, $amount, $type] = $line;
            $memo = $line[3] ?? null;
            $transactionId = $line[4] ?? $transaction?->id;

            if ($amount === 0) {
                continue;
            }

            // A customer can never spend money that is not available (balance minus
            // holds for other pending payments). System (bank) accounts may go negative,
            // e.g. a settlement account is "owed" money until the clearing batch runs.
            if (! $account->isSystem() && $amount < 0 && $account->available_minor + $amount < 0) {
                throw BankingException::insufficientFunds($account->available_minor, -$amount);
            }

            $account->balance_minor += $amount;
            $account->save();

            LedgerEntry::create([
                'journal_id' => $journalId,
                'transaction_id' => $transactionId,
                'account_id' => $account->id,
                'amount_minor' => $amount,
                'balance_after_minor' => $account->balance_minor,
                'entry_type' => $type,
                'memo' => $memo,
            ]);
        }

        return $journalId;
    }

    /** Reserve funds for a pending payment: they stop being "available". */
    public function hold(Account $account, int $amountMinor): void
    {
        $this->assertInTransaction();

        if ($account->available_minor < $amountMinor) {
            throw BankingException::insufficientFunds($account->available_minor, $amountMinor);
        }

        $account->held_minor += $amountMinor;
        $account->save();
    }

    public function release(Account $account, int $amountMinor): void
    {
        $this->assertInTransaction();

        $account->held_minor = max(0, $account->held_minor - $amountMinor);
        $account->save();
    }

    /**
     * Integrity check: the ledger sums to zero, and every account's cached balance
     * equals the sum of its entries. One grouped query.
     */
    public function verify(): array
    {
        $total = (int) LedgerEntry::query()->sum('amount_minor');

        $mismatched = DB::table('accounts')
            ->leftJoinSub(
                DB::table('ledger_entries')->selectRaw('account_id, SUM(amount_minor) AS total')->groupBy('account_id'),
                'sums',
                'sums.account_id',
                '=',
                'accounts.id',
            )
            ->whereRaw('accounts.balance_minor <> COALESCE(sums.total, 0)')
            ->count();

        return [
            'balanced' => $total === 0 && $mismatched === 0,
            'ledger_sum_minor' => $total,
            'mismatched_accounts' => $mismatched,
            'entries' => LedgerEntry::query()->count(),
        ];
    }

    private function assertInTransaction(): void
    {
        if (DB::transactionLevel() === 0) {
            throw new LogicException('Ledger operations must run inside a database transaction.');
        }
    }
}
