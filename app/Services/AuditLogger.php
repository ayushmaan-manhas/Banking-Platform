<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;

class AuditLogger
{
    /**
     * @param  string  $action  dotted verb, e.g. "transaction.approved", "security.pin_locked"
     * @param  string|null  $actorId  defaults to the authenticated user
     */
    public function log(string $action, ?Model $subject = null, array $meta = [], ?string $actorId = null): AuditLog
    {
        return AuditLog::create([
            'actor_id' => $actorId ?? auth('api')->id(),
            'action' => $action,
            'subject_type' => $subject ? class_basename($subject) : null,
            'subject_id' => $subject?->getKey(),
            'ip_address' => request()?->ip(),
            'meta' => $meta ?: null,
        ]);
    }
}
