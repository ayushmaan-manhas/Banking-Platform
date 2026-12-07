<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\TransactionResource;
use App\Models\Transaction;
use App\Services\Banking\PaymentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The operations queue: approve / reject / cancel pending payments, reverse completed ones. */
class TransactionController extends Controller
{
    public function __construct(private readonly PaymentService $payments) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'status' => ['nullable', 'string'],
            'type' => ['nullable', 'string'],
            'direction' => ['nullable', 'in:in,out'],
            'q' => ['nullable', 'string', 'max:100'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'user_id' => ['nullable', 'string'],
        ]);

        $query = Transaction::query()
            ->with(['account', 'user', 'decider:id,first_name,last_name'])
            ->when($filters['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filters['type'] ?? null, fn ($q, $v) => $q->where('type', $v))
            ->when($filters['direction'] ?? null, fn ($q, $v) => $q->where('direction', $v))
            ->when($filters['user_id'] ?? null, fn ($q, $v) => $q->where('user_id', $v))
            ->when($filters['from'] ?? null, fn ($q, $v) => $q->where('created_at', '>=', now()->parse($v)->startOfDay()))
            ->when($filters['to'] ?? null, fn ($q, $v) => $q->where('created_at', '<=', now()->parse($v)->endOfDay()))
            ->when($filters['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w
                ->where('reference', 'like', "%{$v}%")
                ->orWhere('counterparty_name', 'like', "%{$v}%")
                ->orWhere('counterparty_iban', 'like', '%'.str_replace(' ', '', $v).'%')
                ->orWhere('end_to_end_id', $v)));

        // The review queue is worked oldest-first (FIFO); everything else newest-first.
        ($filters['status'] ?? null) === 'pending'
            ? $query->oldest()
            : $query->latest()->orderByDesc('id');

        return TransactionResource::collection($query->paginate(min(50, $request->integer('per_page', 20))));
    }

    public function show(string $id): TransactionResource
    {
        return new TransactionResource(
            Transaction::query()->with(['account', 'user', 'decider', 'ledgerEntries.account'])->findOrFail($id)
        );
    }

    public function approve(Request $request, string $id): TransactionResource
    {
        $data = $request->validate(['note' => ['nullable', 'string', 'max:255']]);

        return $this->fresh($this->payments->approve(Transaction::query()->findOrFail($id), $request->user(), $data['note'] ?? null));
    }

    public function reject(Request $request, string $id): TransactionResource
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']]);

        return $this->fresh($this->payments->reject(Transaction::query()->findOrFail($id), $request->user(), $data['reason']));
    }

    public function cancel(Request $request, string $id): TransactionResource
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        return $this->fresh($this->payments->cancel(Transaction::query()->findOrFail($id), $request->user(), $data['reason'] ?? 'Cancelled by BankTech'));
    }

    public function reverse(Request $request, string $id): TransactionResource
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:255']]);

        return $this->fresh($this->payments->reverse(Transaction::query()->findOrFail($id), $request->user(), $data['reason']));
    }

    public function document(string $id): StreamedResponse
    {
        $tx = Transaction::query()->findOrFail($id);
        abort_unless($tx->document_path && Storage::disk('local')->exists($tx->document_path), 404);

        return Storage::disk('local')->response($tx->document_path, null, ['Content-Disposition' => 'inline']);
    }

    private function fresh(Transaction $tx): TransactionResource
    {
        return new TransactionResource($tx->fresh(['account', 'user', 'decider', 'ledgerEntries.account']));
    }
}
