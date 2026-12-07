<?php

namespace App\Services\Auth;

use App\Exceptions\BankingException;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * 6-digit transaction PIN. Only 1,000,000 combinations, so the hash alone is not the
 * protection: the lockout is. 5 wrong attempts lock PIN use for 15 minutes.
 */
class PinService
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function verify(User $user, string $pin): void
    {
        if (! $user->hasPin()) {
            throw BankingException::conflict('Set up your transaction PIN first.', 'PIN_NOT_SET');
        }

        if ($user->pin_locked_until?->isFuture()) {
            $minutes = max(1, (int) ceil(now()->diffInSeconds($user->pin_locked_until, true) / 60));
            throw new BankingException("Too many wrong PIN attempts. Try again in {$minutes} min.", 'PIN_LOCKED', 423);
        }

        if (Hash::check($pin, $user->pin_hash)) {
            if ($user->pin_failed_attempts > 0) {
                $user->forceFill(['pin_failed_attempts' => 0, 'pin_locked_until' => null])->save();
            }

            return;
        }

        // Atomic increment in SQL (not read-modify-write in PHP), so parallel guesses
        // cannot all read "0 failures" and slip past the limit.
        DB::table('users')->where('id', $user->id)->increment('pin_failed_attempts');
        $attempts = (int) DB::table('users')->where('id', $user->id)->value('pin_failed_attempts');
        $max = (int) config('jwt.pin.max_attempts');

        if ($attempts >= $max) {
            $user->forceFill([
                'pin_failed_attempts' => 0,
                'pin_locked_until' => now()->addMinutes((int) config('jwt.pin.lock_minutes')),
            ])->save();
            $this->audit->log('security.pin_locked', $user, [], $user->id);

            throw new BankingException(
                'Too many wrong PIN attempts. PIN use is locked for '.config('jwt.pin.lock_minutes').' minutes.',
                'PIN_LOCKED',
                423,
            );
        }

        throw new BankingException('Incorrect PIN.', 'PIN_INVALID', 422, ['attempts_left' => $max - $attempts]);
    }

    public function set(User $user, string $pin): void
    {
        $user->forceFill([
            'pin_hash' => Hash::make($pin),
            'pin_set_at' => now(),
            'pin_failed_attempts' => 0,
            'pin_locked_until' => null,
        ])->save();
    }
}
