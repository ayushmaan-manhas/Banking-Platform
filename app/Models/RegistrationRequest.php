<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RegistrationRequest extends Model
{
    use HasUlids;

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';

    // "id" is assignable on purpose: the ULID is generated first so the ID document
    // can be stored under registrations/{id}/ before the row exists.
    protected $guarded = ['pending_email'];

    protected $hidden = ['password_hash', 'id_document_number', 'id_document_path'];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'reviewed_at' => 'datetime',
            // AES-256-CBC with APP_KEY + MAC: the raw column is useless without the key.
            'id_document_number' => 'encrypted',
        ];
    }

    protected function name(): Attribute
    {
        return Attribute::get(fn () => trim("{$this->first_name} {$this->last_name}"));
    }

    /** ID number for display to admins: only the last 4 characters. */
    protected function maskedDocumentNumber(): Attribute
    {
        return Attribute::get(function () {
            $number = (string) $this->id_document_number;

            return str_repeat('•', max(0, strlen($number) - 4)).substr($number, -4);
        });
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
