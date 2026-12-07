<?php

namespace App\Services\Banking;

use App\Enums\TransactionType;
use App\Models\FeeRule;

class FeeService
{
    /**
     * fee = flat + amount * bp / 10,000, rounded half-up, then clamped to [min, max].
     * Integer arithmetic only: no float ever touches money.
     */
    public function calculate(TransactionType $type, int $amountMinor): int
    {
        $rule = FeeRule::query()->where('transaction_type', $type->value)->first();
        if (! $rule) {
            return 0;
        }

        $percentage = intdiv($amountMinor * $rule->percent_bp + 5_000, 10_000);
        $fee = $rule->flat_minor + $percentage;

        if ($rule->min_minor !== null) {
            $fee = max($fee, $rule->min_minor);
        }
        if ($rule->max_minor !== null) {
            $fee = min($fee, $rule->max_minor);
        }

        return $fee;
    }
}
