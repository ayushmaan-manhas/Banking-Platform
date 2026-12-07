<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Payee;
use App\Models\Transaction;
use App\Models\User;
use App\Services\Banking\LedgerService;
use App\Services\SettingsService;
use Illuminate\Support\Str;

class PaymentTest extends \Tests\TestCase
{
    private User $alice;

    private User $bob;

    private string $access;

    protected function setUp(): void
    {
        parent::setUp();

        $this->alice = $this->customer(100000);  // 1,000.00 EUR
        $this->bob = $this->customer();
        [$this->access] = $this->login($this->alice);
    }

    public function test_small_internal_transfer_settles_instantly_and_the_ledger_balances(): void
    {
        $payee = $this->payee($this->alice, ['iban' => $this->mainAccount($this->bob)->iban, 'name' => 'Bob']);

        $this->pay(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 2550])
            ->assertCreated()
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.fee_minor', 0);

        $this->assertSame(97450, $this->mainAccount($this->alice)->balance_minor);
        $this->assertSame(2550, $this->mainAccount($this->bob)->balance_minor);

        // Bob got his own "in" transaction, linked to Alice's "out".
        $incoming = Transaction::query()->where('user_id', $this->bob->id)->firstOrFail();
        $this->assertSame('in', $incoming->direction);
        $this->assertNotNull($incoming->linked_transaction_id);

        $this->assertTrue(app(LedgerService::class)->verify()['balanced']);
    }

    public function test_sepa_payment_is_held_until_an_admin_approves_it(): void
    {
        $payee = $this->payee($this->alice, ['iban' => 'FR7630006000011234567890189', 'name' => 'Sophie']);

        $tx = $this->pay(['payee_id' => $payee->id, 'type' => 'sepa', 'amount_minor' => 20000])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->json('data');

        $account = $this->mainAccount($this->alice);
        $this->assertSame(100000, $account->balance_minor, 'nothing is booked yet');
        $this->assertSame(20100, $account->held_minor, 'amount + 1.00 EUR fee is reserved');
        $this->assertSame(79900, $account->available_minor);

        [$adminAccess] = $this->login($this->admin());
        $this->bearer($adminAccess)->postJson("/api/v1/admin/transactions/{$tx['id']}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'completed');

        $account = $this->mainAccount($this->alice);
        $this->assertSame(79900, $account->balance_minor);
        $this->assertSame(0, $account->held_minor);
        $this->assertSame(100, Account::system('fee_revenue')->balance_minor);
        $this->assertSame(20000, Account::system('sepa_settlement')->balance_minor);
        $this->assertTrue(app(LedgerService::class)->verify()['balanced']);

        // Approving twice is impossible (state machine).
        $this->bearer($adminAccess)->postJson("/api/v1/admin/transactions/{$tx['id']}/approve")
            ->assertStatus(409)->assertJsonPath('code', 'INVALID_STATE');
    }

    public function test_rejection_releases_the_hold(): void
    {
        $payee = $this->payee($this->alice, ['iban' => 'FR7630006000011234567890189', 'name' => 'Sophie']);
        $id = $this->pay(['payee_id' => $payee->id, 'type' => 'sepa', 'amount_minor' => 30000])->json('data.id');

        [$adminAccess] = $this->login($this->admin());
        $this->bearer($adminAccess)->postJson("/api/v1/admin/transactions/{$id}/reject", ['reason' => 'Name mismatch'])
            ->assertOk()->assertJsonPath('data.status', 'rejected');

        $account = $this->mainAccount($this->alice);
        $this->assertSame(100000, $account->balance_minor);
        $this->assertSame(0, $account->held_minor);
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $this->alice->id, 'type' => 'transaction']);
    }

    public function test_insufficient_funds_is_a_clean_domain_error_and_does_not_burn_the_pin_confirmation(): void
    {
        $payee = $this->payee($this->alice, ['iban' => $this->mainAccount($this->bob)->iban, 'name' => 'Bob']);
        $action = $this->stepUp($this->access, 'payment');

        $this->pay(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 100001], $action)
            ->assertStatus(422)
            ->assertJsonPath('code', 'INSUFFICIENT_FUNDS');

        $this->assertSame(0, Transaction::query()->where('user_id', $this->alice->id)->where('direction', 'out')->count());

        // The failed attempt rolled back, so the same PIN confirmation still works once.
        $this->pay(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 1000], $action)->assertCreated();
        $this->pay(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 1000], $action)
            ->assertStatus(403)->assertJsonPath('code', 'STEP_UP_USED');
    }

    public function test_payments_require_a_pin_confirmation(): void
    {
        $payee = $this->payee($this->alice, ['iban' => $this->mainAccount($this->bob)->iban, 'name' => 'Bob']);

        $this->bearer($this->access)
            ->withHeader('Idempotency-Key', (string) Str::uuid())
            ->postJson('/api/v1/payments', $this->body(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 100]))
            ->assertStatus(403)
            ->assertJsonPath('code', 'STEP_UP_REQUIRED');
    }

    public function test_an_idempotency_key_replays_the_first_result_instead_of_paying_twice(): void
    {
        $payee = $this->payee($this->alice, ['iban' => $this->mainAccount($this->bob)->iban, 'name' => 'Bob']);
        $key = (string) Str::uuid();
        $body = ['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 5000];

        $first = $this->pay($body, null, $key)->assertCreated()->assertHeader('Idempotent-Replayed', 'false');
        $retry = $this->pay($body, null, $key)->assertOk()->assertHeader('Idempotent-Replayed', 'true');

        $this->assertSame($first->json('data.id'), $retry->json('data.id'));
        $this->assertSame(95000, $this->mainAccount($this->alice)->balance_minor, 'charged exactly once');

        // Same key, different payment: refused.
        $this->pay(['amount_minor' => 6000] + $body, null, $key)
            ->assertStatus(422)->assertJsonPath('code', 'IDEMPOTENCY_KEY_REUSED');
    }

    public function test_customers_cannot_pay_from_or_see_someone_elses_account(): void
    {
        $payee = $this->payee($this->alice, ['iban' => $this->mainAccount($this->bob)->iban, 'name' => 'Bob']);
        $bobAccount = $this->mainAccount($this->bob);

        $this->pay(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 100, 'account_id' => $bobAccount->id])
            ->assertNotFound();
        $this->bearer($this->access)->getJson("/api/v1/accounts/{$bobAccount->id}")->assertNotFound();
    }

    public function test_sepa_instant_is_capped_and_swift_needs_a_purpose(): void
    {
        app(SettingsService::class)->set(['sepa_instant_max_minor' => 5000], null);
        $sepa = $this->payee($this->alice, ['iban' => 'FR7630006000011234567890189', 'name' => 'Sophie']);
        $swift = $this->payee($this->alice, ['country' => 'US', 'account_number' => '000123456789', 'bic' => 'CHASUS33', 'name' => 'Acme']);

        $this->quote(['payee_id' => $sepa->id, 'type' => 'sepa_instant', 'amount_minor' => 5001])
            ->assertStatus(422)->assertJsonPath('code', 'LIMIT_EXCEEDED');
        $this->quote(['payee_id' => $swift->id, 'type' => 'swift', 'amount_minor' => 5000])
            ->assertStatus(422)->assertJsonPath('code', 'PURPOSE_REQUIRED');
        $this->quote(['payee_id' => $swift->id, 'type' => 'sepa', 'amount_minor' => 5000])
            ->assertStatus(422)->assertJsonPath('code', 'TYPE_NOT_ALLOWED');

        $this->quote(['payee_id' => $swift->id, 'type' => 'swift', 'amount_minor' => 100000, 'purpose' => 'goods'])
            ->assertOk()
            ->assertJsonPath('data.fee_minor', 1600)
            ->assertJsonPath('data.total_minor', 101600)
            ->assertJsonPath('data.sufficient_funds', false);
    }

    public function test_an_admin_can_reverse_a_completed_transfer(): void
    {
        $payee = $this->payee($this->alice, ['iban' => $this->mainAccount($this->bob)->iban, 'name' => 'Bob']);
        $id = $this->pay(['payee_id' => $payee->id, 'type' => 'internal_transfer', 'amount_minor' => 4000])->json('data.id');

        [$adminAccess] = $this->login($this->admin());
        $this->bearer($adminAccess)->postJson("/api/v1/admin/transactions/{$id}/reverse", ['reason' => 'Sent by mistake'])
            ->assertOk()->assertJsonPath('data.status', 'reversed');

        $this->assertSame(100000, $this->mainAccount($this->alice)->balance_minor);
        $this->assertSame(0, $this->mainAccount($this->bob)->balance_minor);
        // Append-only: the 2 original entries are untouched, 2 reversal entries were added
        // (sender leg on the outgoing transaction, recipient leg on the linked incoming one).
        $legs = [$id, Transaction::query()->findOrFail($id)->linked_transaction_id];
        $entries = \App\Models\LedgerEntry::query()->whereIn('transaction_id', $legs)->get();
        $this->assertCount(4, $entries);
        $this->assertSame(2, $entries->where('entry_type', 'reversal')->count());
        $this->assertSame(0, (int) $entries->sum('amount_minor'));
        $this->assertSame('reversed', Transaction::query()->find($legs[1])->status->value);
        $this->assertTrue(app(LedgerService::class)->verify()['balanced']);
    }

    // ---------------------------------------------------------------- helpers

    private function payee(User $owner, array $data): Payee
    {
        app(SettingsService::class)->set(['payees_auto_approve' => true], null);
        [$access] = $this->login($owner);
        $action = $this->stepUp($access, 'payee');

        $id = $this->bearer($access)->withHeader('X-Action-Token', $action)
            ->postJson('/api/v1/payees', $data + ['type' => 'individual'])
            ->assertCreated()
            ->json('data.id');

        $this->flushHeaders(); // default headers persist between test requests

        return Payee::query()->findOrFail($id);
    }

    private function body(array $data): array
    {
        return $data + ['account_id' => $this->mainAccount($this->alice)->id, 'description' => 'Test payment'];
    }

    private function pay(array $data, ?string $action = null, ?string $key = null)
    {
        return $this->bearer($this->access)
            ->withHeader('X-Action-Token', $action ?? $this->stepUp($this->access, 'payment'))
            ->withHeader('Idempotency-Key', $key ?? (string) Str::uuid())
            ->postJson('/api/v1/payments', $this->body($data));
    }

    private function quote(array $data)
    {
        return $this->bearer($this->access)->postJson('/api/v1/payments/quote', $this->body($data));
    }
}
