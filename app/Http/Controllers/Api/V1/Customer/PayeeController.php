<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePayeeRequest;
use App\Http\Resources\PayeeResource;
use App\Services\AuditLogger;
use App\Services\Banking\IbanService;
use App\Services\Banking\PayeeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PayeeController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return PayeeResource::collection(
            $request->user()->payees()
                ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
                ->orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END")
                ->orderBy('name')
                ->get()
        );
    }

    /** Requires X-Action-Token with scope "payee". */
    public function store(StorePayeeRequest $request, PayeeService $payees): JsonResponse
    {
        $payee = $payees->create($request->user(), $request->validated(), $request->attributes->get('action_claims'));

        return (new PayeeResource($payee))->response()->setStatusCode(201);
    }

    /** Only cosmetic fields: changing bank details = a new payee (and a new review). */
    public function update(Request $request, string $id, AuditLogger $audit): PayeeResource
    {
        $payee = $request->user()->payees()->findOrFail($id);
        $payee->update($request->validate([
            'nickname' => ['nullable', 'string', 'max:60'],
            'email' => ['nullable', 'email', 'max:255'],
        ]));
        $audit->log('payee.updated', $payee);

        return new PayeeResource($payee);
    }

    public function destroy(Request $request, string $id, AuditLogger $audit): JsonResponse
    {
        $payee = $request->user()->payees()->findOrFail($id);
        $payee->delete(); // soft delete: past transactions keep pointing at it
        $audit->log('payee.deleted', $payee);

        return response()->json(['message' => 'Payee removed.']);
    }

    /** Live IBAN check while typing: validity, country and whether it banks with us. */
    public function lookupIban(Request $request, IbanService $iban): JsonResponse
    {
        $value = $iban->normalize((string) $request->query('iban'));
        $valid = $iban->isValid($value);
        $country = substr($value, 0, 2);
        $internal = $valid && \App\Models\Account::query()->customer()->where('iban', $value)->exists();

        return response()->json([
            'iban' => $value,
            'valid' => $valid,
            'country' => $valid ? $country : null,
            'country_name' => $valid ? (config("countries.{$country}")[0] ?? null) : null,
            'sepa' => $valid && (config("countries.{$country}")[1] ?? false),
            'banktech' => $internal,
        ]);
    }
}
