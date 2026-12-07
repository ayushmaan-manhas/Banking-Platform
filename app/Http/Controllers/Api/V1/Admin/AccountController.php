<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\BankingException;
use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\TransactionResource;
use App\Models\Account;
use App\Services\AuditLogger;
use App\Services\Banking\PaymentService;
use App\Rules\ValidIban;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class AccountController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return AccountResource::collection(
            Account::query()
                ->when($request->query('kind'), fn ($q, $v) => $q->where('kind', $v))
                ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
                ->when($request->query('q'), fn ($q, $v) => $q->where(fn ($w) => $w
                    ->where('iban', 'like', '%'.str_replace(' ', '', $v).'%')
                    ->orWhere('name', 'like', "%{$v}%")))
                ->with('user')
                ->orderBy('kind')
                ->latest()
                ->paginate(20)
        );
    }

    public function freeze(Request $request, string $id): AccountResource
    {
        return $this->setStatus($request, $id, Account::STATUS_FROZEN, [Account::STATUS_ACTIVE]);
    }

    public function unfreeze(Request $request, string $id): AccountResource
    {
        return $this->setStatus($request, $id, Account::STATUS_ACTIVE, [Account::STATUS_FROZEN]);
    }

    /** Closing needs a zero balance and no pending payments: money is never "lost" with an account. */
    public function close(Request $request, string $id): AccountResource
    {
        $account = DB::transaction(function () use ($id) {
            $account = Account::query()->customer()->lockForUpdate()->findOrFail($id);

            if ($account->balance_minor !== 0 || $account->held_minor !== 0) {
                throw new BankingException('Only accounts with a zero balance and no pending payments can be closed.', 'ACCOUNT_NOT_EMPTY');
            }
            if ($account->status === Account::STATUS_CLOSED) {
                throw BankingException::invalidTransition('closed', 'closed');
            }

            $account->forceFill(['status' => Account::STATUS_CLOSED, 'closed_at' => now()])->save();

            return $account;
        });

        $this->audit->log('account.closed', $account, ['iban' => $account->iban]);

        return new AccountResource($account->load('user'));
    }

    public function deposit(Request $request, string $id, PaymentService $payments): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:1', 'max:100000000'],
            'sender_name' => ['nullable', 'string', 'max:140'],
            'sender_iban' => ['nullable', new ValidIban],
            'description' => ['nullable', 'string', 'max:140'],
        ]);

        $account = Account::query()->customer()->findOrFail($id);
        $tx = $payments->deposit($account, (int) $data['amount_minor'], $data, $request->user());

        return (new TransactionResource($tx->load('account')))->response()->setStatusCode(201);
    }

    private function setStatus(Request $request, string $id, string $to, array $from): AccountResource
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        $account = DB::transaction(function () use ($id, $to, $from) {
            $account = Account::query()->customer()->lockForUpdate()->findOrFail($id);
            if (! in_array($account->status, $from, true)) {
                throw BankingException::invalidTransition($account->status, $to);
            }
            $account->forceFill(['status' => $to])->save();

            return $account;
        });

        $this->audit->log("account.{$to}", $account, ['iban' => $account->iban, 'reason' => $data['reason'] ?? null]);

        return new AccountResource($account->load('user'));
    }
}
