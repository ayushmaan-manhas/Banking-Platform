<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Transaction */
class TransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdmin = $request->user()?->isAdmin();

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'type' => $this->type->value,
            'type_label' => $this->type->label(),
            'direction' => $this->direction,
            'status' => $this->status->value,
            'amount_minor' => $this->amount_minor,
            'fee_minor' => $this->fee_minor,
            'total_minor' => $this->total_minor,
            'currency' => $this->currency,
            'counterparty' => [
                'name' => $this->counterparty_name,
                'iban' => $this->counterparty_iban,
                'account_number' => $this->counterparty_account_number,
                'bic' => $this->counterparty_bic,
                'country' => $this->counterparty_country,
            ],
            'description' => $this->description,
            'purpose' => $this->purpose,
            'end_to_end_id' => $this->end_to_end_id,
            'has_document' => $this->document_path !== null,
            'initiated_via' => $this->initiated_via,
            'decision_reason' => $this->decision_reason,
            'decided_at' => $this->decided_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'linked_transaction_id' => $this->linked_transaction_id,
            'account' => $this->whenLoaded('account', fn () => [
                'id' => $this->account->id,
                'name' => $this->account->name,
                'iban' => $this->account->iban,
            ]),
            'user' => $this->when($isAdmin && $this->relationLoaded('user'), fn () => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->display_name,
                'email' => $this->user->email,
            ] : null),
            'decider' => $this->when($isAdmin && $this->relationLoaded('decider'), fn () => $this->decider?->name),
            'ledger_entries' => $this->when($isAdmin && $this->relationLoaded('ledgerEntries'), fn () => $this->ledgerEntries->map(fn ($e) => [
                'id' => $e->id,
                'journal_id' => $e->journal_id,
                'account' => $e->account ? ($e->account->system_code ?? $e->account->iban) : null,
                'account_name' => $e->account?->name,
                'amount_minor' => $e->amount_minor,
                'balance_after_minor' => $e->balance_after_minor,
                'entry_type' => $e->entry_type,
                'created_at' => $e->created_at?->toIso8601String(),
            ])),
        ];
    }
}
