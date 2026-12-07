<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\CardStatus;
use App\Enums\TransactionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use App\Models\Account;
use App\Models\AuditLog;
use App\Models\Card;
use App\Models\Payee;
use App\Models\RegistrationRequest;
use App\Models\SupportTicket;
use App\Models\Transaction;
use App\Models\User;
use App\Services\Banking\LedgerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /** Cheap counts for the sidebar badges (polled), separate from the heavy dashboard. */
    public function queues(): JsonResponse
    {
        return response()->json($this->queueCounts());
    }

    private function queueCounts(): array
    {
        return [
            'registrations' => RegistrationRequest::query()->where('status', RegistrationRequest::STATUS_PENDING)->count(),
            'transactions' => Transaction::query()->where('status', TransactionStatus::Pending->value)->count(),
            'payees' => Payee::query()->where('status', Payee::STATUS_PENDING)->count(),
            'cards' => Card::query()->where('status', CardStatus::Requested->value)->count(),
            'tickets' => SupportTicket::query()->where('status', SupportTicket::STATUS_OPEN)->count(),
            'messages' => \App\Models\ContactMessage::query()->whereNull('read_at')->count(),
        ];
    }

    public function __invoke(LedgerService $ledger): JsonResponse
    {
        $since = now()->subDays(29)->startOfDay();

        $daily = Transaction::query()
            ->where('status', TransactionStatus::Completed->value)
            ->where('created_at', '>=', $since)
            // Each payment once: the sender's leg (internal transfers also have an "in"
            // leg for the recipient) plus deposits coming from outside the bank.
            ->where(fn ($q) => $q->where('direction', Transaction::DIRECTION_OUT)->orWhere('type', 'deposit'))
            ->selectRaw('DATE(created_at) AS day')
            ->selectRaw("SUM(CASE WHEN direction = 'out' THEN amount_minor ELSE 0 END) AS out_minor")
            ->selectRaw("SUM(CASE WHEN type = 'deposit' THEN amount_minor ELSE 0 END) AS deposits_minor")
            ->selectRaw('SUM(fee_minor) AS fees_minor')
            ->selectRaw('COUNT(*) AS count')
            ->groupBy(DB::raw('DATE(created_at)'))
            ->get()
            ->keyBy('day');

        $series = collect(range(0, 29))->map(function ($i) use ($since, $daily) {
            $day = $since->copy()->addDays($i)->toDateString();

            return [
                'date' => $day,
                'out_minor' => (int) ($daily[$day]->out_minor ?? 0),
                'deposits_minor' => (int) ($daily[$day]->deposits_minor ?? 0),
                'fees_minor' => (int) ($daily[$day]->fees_minor ?? 0),
                'count' => (int) ($daily[$day]->count ?? 0),
            ];
        });

        // One query for all customer-money totals.
        $money = Account::query()->customer()
            ->selectRaw('COALESCE(SUM(balance_minor), 0) AS balance, COALESCE(SUM(held_minor), 0) AS held, COUNT(*) AS accounts')
            ->first();

        return response()->json([
            'customers' => [
                'total' => User::query()->customers()->count(),
                'active' => User::query()->customers()->where('status', User::STATUS_ACTIVE)->count(),
                'new_this_month' => User::query()->customers()->where('created_at', '>=', now()->startOfMonth())->count(),
            ],
            'queues' => $this->queueCounts(),
            'money' => [
                'customer_balances_minor' => (int) $money->balance,
                'held_minor' => (int) $money->held,
                'accounts' => (int) $money->accounts,
                'fee_revenue_minor' => (int) Account::query()->where('system_code', 'fee_revenue')->value('balance_minor'),
                'volume_30d_minor' => (int) $series->sum('out_minor'),
                'fees_30d_minor' => (int) $series->sum('fees_minor'),
            ],
            'series' => $series,
            'ledger' => $ledger->verify(),
            'system_accounts' => Account::query()->where('kind', Account::KIND_SYSTEM)->orderBy('system_code')
                ->get(['id', 'system_code', 'name', 'balance_minor']),
            'pending' => TransactionResource::collection(
                Transaction::query()->where('status', TransactionStatus::Pending->value)->with(['account', 'user'])->oldest()->limit(6)->get()
            ),
            'activity' => AuditLog::query()->with('actor:id,first_name,last_name')->latest('id')->limit(8)->get()
                ->map(fn ($log) => [
                    'id' => $log->id,
                    'action' => $log->action,
                    'actor' => $log->actor?->name ?? 'System',
                    'subject_type' => $log->subject_type,
                    'created_at' => $log->created_at?->toIso8601String(),
                ]),
        ]);
    }
}
