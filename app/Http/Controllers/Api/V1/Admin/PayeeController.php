<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PayeeResource;
use App\Models\Payee;
use App\Services\Banking\PayeeService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PayeeController extends Controller
{
    public function __construct(private readonly PayeeService $payees) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $status = $request->query('status', Payee::STATUS_PENDING);

        return PayeeResource::collection(
            Payee::query()
                ->when($status !== 'all', fn ($q) => $q->where('status', $status))
                ->when($request->query('q'), fn ($q, $v) => $q->where(fn ($w) => $w
                    ->where('name', 'like', "%{$v}%")
                    ->orWhere('iban', 'like', '%'.str_replace(' ', '', $v).'%')))
                ->with('user')
                ->oldest()
                ->paginate(20)
        );
    }

    public function approve(Request $request, string $id): PayeeResource
    {
        return new PayeeResource($this->payees->approve(Payee::query()->findOrFail($id), $request->user())->load('user'));
    }

    public function reject(Request $request, string $id): PayeeResource
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']]);

        return new PayeeResource($this->payees->reject(Payee::query()->findOrFail($id), $request->user(), $data['reason'])->load('user'));
    }
}
