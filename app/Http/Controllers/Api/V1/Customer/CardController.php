<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\CardResource;
use App\Models\Card;
use App\Services\Auth\ActionTokenService;
use App\Services\Banking\CardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CardController extends Controller
{
    public function __construct(private readonly CardService $cards) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return CardResource::collection($request->user()->cards()->with('account')->latest()->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'account_id' => ['required', 'string'],
            'type' => ['required', Rule::in(['virtual', 'physical'])],
            'design' => ['nullable', Rule::in(['aurora', 'midnight', 'sunset', 'glacier'])],
        ]);

        $account = $request->user()->accounts()->customer()->findOrFail($data['account_id']);
        $card = $this->cards->request($request->user(), $account, $data['type'], $data['design'] ?? 'aurora');

        return (new CardResource($card->load('account')))->response()->setStatusCode(201);
    }

    public function freeze(Request $request, string $id): CardResource
    {
        return new CardResource($this->cards->freeze($this->card($request, $id))->load('account'));
    }

    public function unfreeze(Request $request, string $id): CardResource
    {
        return new CardResource($this->cards->unfreeze($this->card($request, $id))->load('account'));
    }

    public function cancel(Request $request, string $id): CardResource
    {
        return new CardResource($this->cards->cancelRequest($this->card($request, $id))->load('account'));
    }

    public function activate(Request $request, string $id): CardResource
    {
        $data = $request->validate(['last4' => ['required', 'digits:4']]);

        return new CardResource($this->cards->activate($this->card($request, $id), $data['last4'])->load('account'));
    }

    public function settings(Request $request, string $id): CardResource
    {
        $data = $request->validate([
            'daily_limit_minor' => ['sometimes', 'integer', 'min:1000'],
            'online_payments' => ['sometimes', 'boolean'],
            'contactless' => ['sometimes', 'boolean'],
        ]);

        return new CardResource($this->cards->updateSettings($this->card($request, $id), $data)->load('account'));
    }

    /** Requires X-Action-Token with scope "card_reveal" (burnt here, single use). */
    public function reveal(Request $request, string $id, ActionTokenService $actionTokens): JsonResponse
    {
        $card = $this->card($request, $id);

        $details = DB::transaction(function () use ($card, $request, $actionTokens) {
            $actionTokens->consume($request->attributes->get('action_claims'));

            return $this->cards->reveal($card);
        });

        return response()->json(['data' => $details]);
    }

    private function card(Request $request, string $id): Card
    {
        return $request->user()->cards()->findOrFail($id);
    }
}
