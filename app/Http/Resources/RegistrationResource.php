<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\RegistrationRequest */
class RegistrationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'type' => $this->type,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'age' => $this->date_of_birth?->age,
            'nationality' => $this->nationality,
            'address' => [
                'street' => $this->street,
                'postal_code' => $this->postal_code,
                'city' => $this->city,
                'country' => $this->country,
            ],
            'business_name' => $this->business_name,
            'registration_number' => $this->registration_number,
            'vat_number' => $this->vat_number,
            'id_document_type' => $this->id_document_type,
            'id_document_number' => $this->masked_document_number,
            'id_document_mime' => $this->id_document_mime,
            'status' => $this->status,
            'ip_address' => $this->ip_address,
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'reviewer' => $this->whenLoaded('reviewer', fn () => $this->reviewer?->name),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
