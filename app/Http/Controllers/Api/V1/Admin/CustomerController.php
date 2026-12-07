<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\BankingException;
use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\CardResource;
use App\Http\Resources\PayeeResource;
use App\Http\Resources\TicketResource;
use App\Http\Resources\TransactionResource;
use App\Http\Resources\UserResource;
use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Auth\TokenService;
use App\Services\RegistrationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $q = $request->query('q');

        return UserResource::collection(
            User::query()->customers()
                ->when($request->query('status'), fn ($query, $v) => $query->where('status', $v))
                ->when($q, fn ($query) => $query->where(fn ($w) => $w
                    ->where('email', 'like', "%{$q}%")
                    ->orWhere('first_name', 'like', "%{$q}%")
                    ->orWhere('last_name', 'like', "%{$q}%")
                    ->orWhere('business_name', 'like', "%{$q}%")
                    ->orWhereHas('accounts', fn ($a) => $a->where('iban', 'like', '%'.str_replace(' ', '', $q).'%'))))
                ->with('accounts')
                ->withCount(['accounts', 'cards'])
                ->latest()
                ->paginate(max(1, min(100, $request->integer('per_page', 15))))
        );
    }

    public function show(string $id): JsonResponse
    {
        $user = User::query()->customers()->with('accounts')->findOrFail($id);

        return response()->json([
            'data' => new UserResource($user),
            'cards' => CardResource::collection($user->cards()->with('account')->latest()->get()),
            'payees' => PayeeResource::collection($user->payees()->latest()->get()),
            'transactions' => TransactionResource::collection(
                Transaction::query()->whereIn('account_id', $user->accounts->pluck('id'))->with('account')->latest()->limit(15)->get()
            ),
            'tickets' => TicketResource::collection($user->supportTickets()->latest()->limit(10)->get()),
            'sessions' => $user->authSessions()->active()->latest('last_used_at')->get(['id', 'client', 'device_name', 'ip_address', 'last_used_at', 'created_at']),
        ]);
    }

    public function updateStatus(Request $request, string $id, TokenService $tokens): UserResource
    {
        $data = $request->validate([
            'status' => ['required', Rule::in([User::STATUS_ACTIVE, User::STATUS_SUSPENDED])],
            'reason' => ['required_if:status,suspended', 'nullable', 'string', 'max:255'],
        ]);

        $user = User::query()->customers()->findOrFail($id);
        $user->forceFill(['status' => $data['status']])->save();

        if ($data['status'] === User::STATUS_SUSPENDED) {
            // Suspension must take effect now, not when the access token expires.
            $tokens->revokeAllForUser($user, 'suspended');
        }

        $this->audit->log("customer.{$data['status']}", $user, ['reason' => $data['reason'] ?? null]);

        return new UserResource($user->load('accounts'));
    }

    public function unlockPin(string $id): UserResource
    {
        $user = User::query()->customers()->findOrFail($id);
        $user->forceFill(['pin_failed_attempts' => 0, 'pin_locked_until' => null])->save();
        $this->audit->log('customer.pin_unlocked', $user);

        return new UserResource($user);
    }

    public function revokeSessions(string $id, TokenService $tokens): JsonResponse
    {
        $user = User::query()->customers()->findOrFail($id);
        $count = $tokens->revokeAllForUser($user, 'admin_revoked');
        $this->audit->log('customer.sessions_revoked', $user, ['count' => $count]);

        return response()->json(['message' => "Signed out of {$count} device(s).", 'count' => $count]);
    }

    public function openAccount(Request $request, string $id, RegistrationService $registrations): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:80']]);
        $user = User::query()->customers()->findOrFail($id);

        if (! $user->isActive()) {
            throw new BankingException('Reactivate the customer before opening accounts.', 'CUSTOMER_SUSPENDED');
        }
        if ($user->accounts()->where('status', '!=', Account::STATUS_CLOSED)->count() >= 5) {
            throw BankingException::limitExceeded('A customer can hold at most 5 open accounts.');
        }

        $account = $registrations->openAccount($user, $request->user(), $data['name']);

        return (new AccountResource($account))->response()->setStatusCode(201);
    }
}
