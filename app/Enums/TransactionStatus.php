<?php

namespace App\Enums;

/**
 * Explicit state machine. Every change goes through canTransitionTo(), so a
 * completed payment can never become "pending" again, a rejected one can never
 * be approved, and so on.
 *
 *   pending ──approve──▶ completed ──reverse──▶ reversed
 *      │
 *      ├──reject──▶ rejected        (compliance decision by an admin)
 *      └──cancel──▶ cancelled       (withdrawn by the customer or an admin)
 */
enum TransactionStatus: string
{
    case Pending = 'pending';
    case Completed = 'completed';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';
    case Reversed = 'reversed';

    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::Pending => in_array($next, [self::Completed, self::Rejected, self::Cancelled], true),
            self::Completed => $next === self::Reversed,
            default => false,
        };
    }

    public function isFinal(): bool
    {
        return in_array($this, [self::Rejected, self::Cancelled, self::Reversed], true);
    }
}
