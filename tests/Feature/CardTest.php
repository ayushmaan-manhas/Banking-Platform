<?php

namespace Tests\Feature;

use App\Models\Card;
use Illuminate\Support\Facades\Notification;

class CardTest extends \Tests\TestCase
{
    public function test_a_shipped_card_hides_its_digits_until_the_customer_proves_they_hold_it(): void
    {
        Notification::fake();

        $customer = $this->customer();
        [$access] = $this->login($customer);
        [$adminAccess] = $this->login($this->admin(), 'Password#2026');

        $cardId = $this->bearer($access)
            ->postJson('/api/v1/cards', ['account_id' => $this->mainAccount($customer)->id, 'type' => 'physical'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'requested')
            ->json('data.id');

        $this->bearer($adminAccess)->postJson("/api/v1/admin/cards/{$cardId}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'shipped');

        $last4 = Card::query()->findOrFail($cardId)->pan_last4;

        // The customer cannot read the activation digits from the app...
        $this->bearer($access)->getJson('/api/v1/cards')
            ->assertOk()
            ->assertJsonPath('data.0.last4', null)
            ->assertJsonPath('data.0.masked_pan', null);

        // ...while staff still can (card support).
        $this->bearer($adminAccess)->getJson('/api/v1/admin/cards')
            ->assertOk()
            ->assertJsonPath('data.0.last4', $last4);

        $wrong = $last4 === '0000' ? '1111' : '0000';
        $this->bearer($access)->postJson("/api/v1/cards/{$cardId}/activate", ['last4' => $wrong])
            ->assertJsonPath('code', 'CARD_DIGITS_MISMATCH');

        $this->bearer($access)->postJson("/api/v1/cards/{$cardId}/activate", ['last4' => $last4])
            ->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.last4', $last4);
    }
}
