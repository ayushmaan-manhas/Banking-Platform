<?php

namespace App\Models;

use App\Enums\CardStatus;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Card extends Model
{
    use HasUlids;

    protected $guarded = ['id'];

    // Never serialised, even by accident (e.g. a future toArray() in a log line).
    protected $hidden = ['pan_encrypted', 'cvv_encrypted', 'pan_fingerprint'];

    protected function casts(): array
    {
        return [
            'status' => CardStatus::class,
            // Encrypted at rest with APP_KEY. A real issuer would keep PANs in a PCI-DSS
            // vault / HSM and the app would only ever see a token.
            'pan_encrypted' => 'encrypted',
            'cvv_encrypted' => 'encrypted',
            'daily_limit_minor' => 'integer',
            'online_payments' => 'boolean',
            'contactless' => 'boolean',
            'requested_at' => 'datetime',
            'issued_at' => 'datetime',
            'frozen_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function maskedPan(): ?string
    {
        return $this->pan_last4 ? '•••• •••• •••• '.$this->pan_last4 : null;
    }
}
