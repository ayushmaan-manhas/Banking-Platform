<?php

namespace App\Services\Auth;

use App\Exceptions\BankingException;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

/**
 * Burns a step-up action token. Call it INSIDE the DB transaction of the action it
 * authorises: if the action fails and rolls back, the burn rolls back too and the
 * customer does not have to re-enter the PIN for a validation error.
 */
class ActionTokenService
{
    public function consume(object $claims): void
    {
        try {
            DB::table('used_action_tokens')->insert([
                'jti' => $claims->jti,
                'user_id' => $claims->sub,
                'scope' => $claims->scope,
                'expires_at' => CarbonImmutable::createFromTimestamp($claims->exp),
                'used_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException) {
            throw BankingException::forbidden('This PIN confirmation was already used. Confirm with your PIN again.', 'STEP_UP_USED');
        }
    }

    /** Rows are only needed until the token would have expired anyway. */
    public function purgeExpired(): int
    {
        return DB::table('used_action_tokens')->where('expires_at', '<', now()->subMinute())->delete();
    }
}
