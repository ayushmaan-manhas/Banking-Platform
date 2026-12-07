<?php

namespace App\Http\Resources;

use App\Enums\CardStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Card */
class CardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // A shipped physical card is activated by typing the last 4 digits printed on it,
        // which proves the customer holds the plastic. Showing those digits in the app
        // before activation would make that check worthless, so customers don't see them.
        $hideDigits = $this->status === CardStatus::Shipped && ! $request->user()?->isAdmin();

        return [
            'id' => $this->id,
            'type' => $this->type,
            'network' => $this->network,
            'cardholder_name' => $this->cardholder_name,
            'masked_pan' => $hideDigits ? null : $this->maskedPan(),
            'last4' => $hideDigits ? null : $this->pan_last4,
            'expiry' => $this->expiry_month ? sprintf('%02d/%02d', $this->expiry_month, $this->expiry_year % 100) : null,
            'status' => $this->status->value,
            'design' => $this->design,
            'daily_limit_minor' => $this->daily_limit_minor,
            'online_payments' => $this->online_payments,
            'contactless' => $this->contactless,
            'decision_reason' => $this->decision_reason,
            'requested_at' => $this->requested_at?->toIso8601String(),
            'issued_at' => $this->issued_at?->toIso8601String(),
            'frozen_at' => $this->frozen_at?->toIso8601String(),
            'account' => $this->whenLoaded('account', fn () => [
                'id' => $this->account->id,
                'name' => $this->account->name,
                'iban' => $this->account->iban,
            ]),
            'user' => $this->when($request->user()?->isAdmin() && $this->relationLoaded('user'), fn () => [
                'id' => $this->user->id,
                'name' => $this->user->display_name,
                'email' => $this->user->email,
            ]),
        ];
    }
}
