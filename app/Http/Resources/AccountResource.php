<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Account */
class AccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kind' => $this->kind,
            'system_code' => $this->system_code,
            'name' => $this->name,
            'iban' => $this->iban,
            'bic' => $this->bic,
            'currency' => $this->currency,
            'status' => $this->status,
            'balance_minor' => $this->balance_minor,
            'held_minor' => $this->held_minor,
            'available_minor' => $this->available_minor,
            'created_at' => $this->created_at?->toIso8601String(),
            'closed_at' => $this->closed_at?->toIso8601String(),
            'user' => $this->whenLoaded('user', fn () => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->display_name,
                'email' => $this->user->email,
            ] : null),
        ];
    }
}
