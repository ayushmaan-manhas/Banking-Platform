<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Account extends Model
{
    use HasUlids;

    public const KIND_CUSTOMER = 'customer';
    public const KIND_SYSTEM = 'system';

    public const STATUS_ACTIVE = 'active';
    public const STATUS_FROZEN = 'frozen';
    public const STATUS_CLOSED = 'closed';

    protected $guarded = ['id', 'balance_minor', 'held_minor'];

    protected function casts(): array
    {
        return [
            'balance_minor' => 'integer',
            'held_minor' => 'integer',
            'closed_at' => 'datetime',
        ];
    }

    /** Money the customer can spend now: booked balance minus open holds. */
    protected function availableMinor(): Attribute
    {
        return Attribute::get(fn () => $this->balance_minor - $this->held_minor);
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function isSystem(): bool
    {
        return $this->kind === self::KIND_SYSTEM;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(LedgerEntry::class);
    }

    public function scopeCustomer(Builder $query): void
    {
        $query->where('kind', self::KIND_CUSTOMER);
    }

    public static function system(string $code): self
    {
        return static::query()->where('system_code', $code)->firstOrFail();
    }
}
