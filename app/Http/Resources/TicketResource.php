<?php

namespace App\Http\Resources;

use App\Models\SupportTicket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\SupportTicket */
class TicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'subject' => $this->subject,
            'category' => $this->category,
            'category_label' => SupportTicket::CATEGORIES[$this->category] ?? $this->category,
            'priority' => $this->priority,
            'status' => $this->status,
            'last_reply_at' => $this->last_reply_at?->toIso8601String(),
            'last_reply_by' => $this->last_reply_by,
            'closed_at' => $this->closed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'messages_count' => $this->whenCounted('messages'),
            'transaction' => $this->whenLoaded('transaction', fn () => $this->transaction ? [
                'id' => $this->transaction->id,
                'reference' => $this->transaction->reference,
                'amount_minor' => $this->transaction->amount_minor,
                'status' => $this->transaction->status->value,
            ] : null),
            'user' => $this->when($request->user()?->isAdmin() && $this->relationLoaded('user'), fn () => [
                'id' => $this->user->id,
                'name' => $this->user->display_name,
                'email' => $this->user->email,
            ]),
            'messages' => $this->whenLoaded('messages', fn () => $this->messages->map(fn ($m) => [
                'id' => $m->id,
                'body' => $m->body,
                'is_staff' => $m->is_staff,
                // Customers see one team voice; staff see which colleague answered.
                'author' => $m->is_staff
                    ? ($request->user()?->isAdmin() ? ($m->author?->name ?? 'BankTech Support') : 'BankTech Support')
                    : ($m->author?->first_name ?? 'You'),
                'attachment_name' => $m->attachment_name,
                'created_at' => $m->created_at?->toIso8601String(),
            ])),
        ];
    }
}
