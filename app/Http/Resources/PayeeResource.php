<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Payee */
class PayeeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'name' => $this->name,
            'nickname' => $this->nickname,
            'iban' => $this->iban,
            'account_number' => $this->account_number,
            'bic' => $this->bic,
            'country' => $this->country,
            'country_name' => config("countries.{$this->country}")[0] ?? $this->country,
            'email' => $this->email,
            'is_internal' => $this->isInternal(),
            'is_sepa' => $this->isSepa(),
            'status' => $this->status,
            'rejection_reason' => $this->rejection_reason,
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'user' => $this->when($request->user()?->isAdmin() && $this->relationLoaded('user'), fn () => [
                'id' => $this->user->id,
                'name' => $this->user->display_name,
                'email' => $this->user->email,
            ]),
        ];
    }
}
