<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Payee extends Model
{
    use HasUlids, SoftDeletes;

    public const STATUS_PENDING = 'pending';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_REJECTED = 'rejected';

    protected $guarded = ['id', 'active_iban'];

    protected function casts(): array
    {
        return ['reviewed_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function internalAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'internal_account_id');
    }

    public function isInternal(): bool
    {
        return $this->internal_account_id !== null;
    }

    public function isSepa(): bool
    {
        return (bool) (config("countries.{$this->country}")[1] ?? false);
    }

    public function scopeActive(Builder $query): void
    {
        $query->where('status', self::STATUS_ACTIVE);
    }
}
