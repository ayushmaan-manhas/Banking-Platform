<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Enums\CardStatus;
use App\Enums\TransactionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\TransactionResource;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OverviewController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $accounts = $user->accounts()->customer()->where('status', '!=', 'closed')->orderBy('created_at')->get();
        $accountIds = $accounts->pluck('id');

        // Daily money in / out for the last 30 days in ONE grouped query
        // (conditional aggregation instead of two queries or a PHP loop).
        $since = now()->subDays(29)->startOfDay();
        $daily = Transaction::query()
            ->whereIn('account_id', $accountIds)
            ->where('status', TransactionStatus::Completed->value)
            ->where('created_at', '>=', $since)
            ->selectRaw('DATE(created_at) AS day')
            ->selectRaw("SUM(CASE WHEN direction = 'in' THEN amount_minor ELSE 0 END) AS in_minor")
            ->selectRaw("SUM(CASE WHEN direction = 'out' THEN amount_minor + fee_minor ELSE 0 END) AS out_minor")
            ->groupBy(DB::raw('DATE(created_at)'))
            ->get()
            ->keyBy('day');

        $series = collect(range(0, 29))->map(function ($i) use ($since, $daily) {
            $day = $since->copy()->addDays($i)->toDateString();

            return [
                'date' => $day,
                'in_minor' => (int) ($daily[$day]->in_minor ?? 0),
                'out_minor' => (int) ($daily[$day]->out_minor ?? 0),
            ];
        });

        $monthStart = now()->startOfMonth();

        return response()->json([
            'accounts' => AccountResource::collection($accounts),
            'totals' => [
                'balance_minor' => $accounts->sum('balance_minor'),
                'held_minor' => $accounts->sum('held_minor'),
                'available_minor' => $accounts->sum(fn ($a) => $a->available_minor),
                'month_in_minor' => (int) $series->filter(fn ($d) => $d['date'] >= $monthStart->toDateString())->sum('in_minor'),
                'month_out_minor' => (int) $series->filter(fn ($d) => $d['date'] >= $monthStart->toDateString())->sum('out_minor'),
            ],
            'series' => $series,
            'recent' => TransactionResource::collection(
                Transaction::query()->whereIn('account_id', $accountIds)->with('account')->latest()->limit(6)->get()
            ),
            'pending_count' => Transaction::query()->where('user_id', $user->id)->where('status', TransactionStatus::Pending->value)->count(),
            'cards' => [
                'active' => $user->cards()->where('status', CardStatus::Active->value)->count(),
                'total' => $user->cards()->whereNotIn('status', [CardStatus::Rejected->value, CardStatus::Cancelled->value])->count(),
            ],
            'open_tickets' => $user->supportTickets()->where('status', '!=', 'closed')->count(),
        ]);
    }
}
