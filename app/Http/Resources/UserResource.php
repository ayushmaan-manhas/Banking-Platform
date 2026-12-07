<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'role' => $this->role,
            'status' => $this->status,
            'type' => $this->type,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'name' => $this->name,
            'display_name' => $this->display_name,
            'business_name' => $this->business_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'nationality' => $this->nationality,
            'address' => [
                'street' => $this->street,
                'postal_code' => $this->postal_code,
                'city' => $this->city,
                'country' => $this->country,
            ],
            'registration_number' => $this->registration_number,
            'vat_number' => $this->vat_number,
            'has_pin' => $this->hasPin(),
            'pin_locked_until' => $this->pin_locked_until?->isFuture() ? $this->pin_locked_until->toIso8601String() : null,
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'accounts' => AccountResource::collection($this->whenLoaded('accounts')),
            'accounts_count' => $this->whenCounted('accounts'),
            'cards_count' => $this->whenCounted('cards'),
        ];
    }
}
