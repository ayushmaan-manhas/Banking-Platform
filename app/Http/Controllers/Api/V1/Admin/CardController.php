<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CardResource;
use App\Models\Card;
use App\Models\User;
use App\Services\Banking\CardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class CardController extends Controller
{
    public function __construct(private readonly CardService $cards) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return CardResource::collection(
            Card::query()
                ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
                ->when($request->query('type'), fn ($q, $v) => $q->where('type', $v))
                ->when($request->query('q'), fn ($q, $v) => $q->where(fn ($w) => $w
                    ->where('cardholder_name', 'like', '%'.strtoupper($v).'%')
                    ->orWhere('pan_last4', $v)))
                ->with(['user', 'account'])
                ->orderByRaw("CASE status WHEN 'requested' THEN 0 ELSE 1 END")
                ->latest()
                ->paginate(20)
        );
    }

    /** Admin provides a card to a customer directly (no request needed). */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'string'],
            'account_id' => ['required', 'string'],
            'type' => ['required', Rule::in(['virtual', 'physical'])],
            'design' => ['nullable', Rule::in(['aurora', 'midnight', 'sunset', 'glacier'])],
        ]);

        $user = User::query()->customers()->findOrFail($data['user_id']);
        $account = $user->accounts()->findOrFail($data['account_id']);

        $card = $this->cards->request($user, $account, $data['type'], $data['design'] ?? 'aurora');
        $card = $this->cards->issue($card, $request->user());

        return (new CardResource($card->load(['user', 'account'])))->response()->setStatusCode(201);
    }

    public function approve(Request $request, string $id): CardResource
    {
        return new CardResource($this->cards->issue(Card::query()->findOrFail($id), $request->user())->load(['user', 'account']));
    }

    public function reject(Request $request, string $id): CardResource
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']]);

        return new CardResource($this->cards->reject(Card::query()->findOrFail($id), $request->user(), $data['reason'])->load(['user', 'account']));
    }

    public function block(Request $request, string $id): CardResource
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']]);

        return new CardResource($this->cards->block(Card::query()->findOrFail($id), $request->user(), $data['reason'])->load(['user', 'account']));
    }
}
