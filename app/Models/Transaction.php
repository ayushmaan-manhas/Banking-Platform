<?php

namespace App\Models;

use App\Enums\TransactionStatus;
use App\Enums\TransactionType;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Transaction extends Model
{
    use HasUlids;

    public const DIRECTION_OUT = 'out';
    public const DIRECTION_IN = 'in';

    protected $guarded = ['id'];

    protected $hidden = ['request_hash', 'document_path'];

    protected function casts(): array
    {
        return [
            'type' => TransactionType::class,
            'status' => TransactionStatus::class,
            'amount_minor' => 'integer',
            'fee_minor' => 'integer',
            'decided_at' => 'datetime',
            'completed_at' => 'datetime',
            'metadata' => 'array',
        ];
    }

    /** What leaves the customer's account: principal + fee (the customer pays fees). */
    protected function totalMinor(): Attribute
    {
        return Attribute::get(fn () => $this->direction === self::DIRECTION_OUT
            ? $this->amount_minor + $this->fee_minor
            : $this->amount_minor);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function payee(): BelongsTo
    {
        return $this->belongsTo(Payee::class)->withTrashed();
    }

    public function counterpartyAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'counterparty_account_id');
    }

    public function linkedTransaction(): BelongsTo
    {
        return $this->belongsTo(self::class, 'linked_transaction_id');
    }

    public function initiator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'initiated_by');
    }

    public function decider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(LedgerEntry::class);
    }
}
