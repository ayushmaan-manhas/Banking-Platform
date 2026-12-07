<?php

namespace Tests\Feature;

use App\Jobs\DeliverAnnouncement;
use App\Models\Announcement;
use App\Models\RegistrationRequest;
use App\Models\User;
use App\Services\Banking\IbanService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

class OnboardingAndSupportTest extends \Tests\TestCase
{
    private function application(array $overrides = []): array
    {
        return $overrides + [
            'type' => 'individual',
            'first_name' => 'Emma',
            'last_name' => 'Rossi',
            'email' => 'emma@example.it',
            'phone' => '+39 347 123 4567',
            'date_of_birth' => '1999-08-14',
            'nationality' => 'IT',
            'street' => 'Via Torino 42',
            'postal_code' => '20123',
            'city' => 'Milano',
            'country' => 'IT',
            'id_document_type' => 'passport',
            'id_document_number' => 'YA1234567',
            'id_document' => UploadedFile::fake()->create('passport.pdf', 200, 'application/pdf'),
            'password' => 'Str0ng#Password',
            'password_confirmation' => 'Str0ng#Password',
            'terms' => true,
        ];
    }

    public function test_a_guest_applies_and_an_admin_approval_opens_a_working_account(): void
    {
        Storage::fake('local');
        Notification::fake();

        $this->postJson('/api/v1/registrations', $this->application())
            ->assertCreated()
            ->assertJsonStructure(['reference']);

        $registration = RegistrationRequest::query()->firstOrFail();
        Storage::disk('local')->assertExists($registration->id_document_path);
        $this->assertNotSame('YA1234567', $registration->getRawOriginal('id_document_number'), 'ID number is encrypted at rest');

        // Cannot sign in while pending.
        $this->postJson('/api/v1/auth/login', ['email' => 'emma@example.it', 'password' => 'Str0ng#Password'])
            ->assertStatus(403)->assertJsonPath('code', 'APPLICATION_PENDING');

        [$admin] = $this->login($this->admin());
        $this->bearer($admin)->postJson("/api/v1/admin/registrations/{$registration->id}/approve", ['issue_virtual_card' => true])
            ->assertOk();

        $user = User::query()->where('email', 'emma@example.it')->firstOrFail();
        $account = $user->accounts()->firstOrFail();
        $this->assertTrue(app(IbanService::class)->isValid($account->iban));
        $this->assertSame(1, $user->cards()->where('status', 'active')->count());
        Notification::assertSentTo($user, \App\Notifications\Registration\RegistrationApproved::class);

        // The password chosen at application time works.
        $this->postJson('/api/v1/auth/login', ['email' => 'emma@example.it', 'password' => 'Str0ng#Password'])->assertOk();
    }

    public function test_declining_deletes_the_application_and_its_document(): void
    {
        Storage::fake('local');
        Notification::fake();

        $this->postJson('/api/v1/registrations', $this->application())->assertCreated();
        $registration = RegistrationRequest::query()->firstOrFail();

        [$admin] = $this->login($this->admin());
        $this->bearer($admin)->deleteJson("/api/v1/admin/registrations/{$registration->id}", ['reason' => 'Document unreadable'])
            ->assertOk();

        $this->assertDatabaseCount('registration_requests', 0);
        Storage::disk('local')->assertMissing($registration->id_document_path);
        $this->assertDatabaseHas('audit_logs', ['action' => 'registration.declined']);
    }

    public function test_an_email_can_have_only_one_pending_application(): void
    {
        Storage::fake('local');
        Notification::fake();

        $this->postJson('/api/v1/registrations', $this->application())->assertCreated();

        // Same email (any case) while the first one is still pending: refused.
        $this->postJson('/api/v1/registrations', $this->application(['email' => 'EMMA@example.it']))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        $this->assertSame(1, RegistrationRequest::query()->count());

        // The database enforces it too (unique index on the generated pending_email
        // column), so even a race past the validator cannot create a second one.
        $this->expectException(\Illuminate\Database\UniqueConstraintViolationException::class);
        $copy = RegistrationRequest::query()->firstOrFail()->replicate(['pending_email']);
        $copy->reference = 'RG-DUPLICATE';
        $copy->save();
    }

    public function test_registration_validates_age_residence_and_password_strength(): void
    {
        Storage::fake('local');

        $this->postJson('/api/v1/registrations', $this->application([
            'date_of_birth' => now()->subYears(17)->toDateString(),
            'country' => 'US',
            'password' => 'weak',
            'password_confirmation' => 'weak',
        ]))->assertStatus(422)
            ->assertJsonPath('code', 'VALIDATION_FAILED')
            ->assertJsonValidationErrors(['date_of_birth', 'country', 'password']);
    }

    public function test_tickets_flow_between_customer_and_staff(): void
    {
        $customer = $this->customer();
        [$access] = $this->login($customer);

        $ticketId = $this->bearer($access)->postJson('/api/v1/tickets', [
            'subject' => 'Card not arrived',
            'category' => 'card',
            'message' => 'My physical card has not arrived after two weeks.',
        ])->assertCreated()->assertJsonPath('data.status', 'open')->json('data.id');

        [$admin] = $this->login($this->admin());
        $this->bearer($admin)->postJson("/api/v1/admin/tickets/{$ticketId}/messages", ['message' => 'We sent a replacement today.'])
            ->assertOk()
            ->assertJsonPath('data.status', 'answered')
            ->assertJsonCount(2, 'data.messages');

        $this->bearer($access)->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.kind', 'ticket');

        // Another customer cannot read it.
        [$other] = $this->login($this->customer());
        $this->bearer($other)->getJson("/api/v1/tickets/{$ticketId}")->assertNotFound();
    }

    public function test_announcements_reach_every_active_customer_exactly_once(): void
    {
        $customers = collect([$this->customer(), $this->customer(), $this->customer()]);
        $suspended = $this->customer(0, ['status' => User::STATUS_SUSPENDED]);

        [$admin] = $this->login($this->admin());
        $this->bearer($admin)->postJson('/api/v1/admin/announcements', [
            'title' => 'Maintenance on Sunday',
            'body' => 'The app will be unavailable from 02:00 to 03:00 CET.',
            'level' => 'warning',
        ])->assertCreated();

        $announcement = Announcement::query()->firstOrFail();
        $this->assertSame(3, $announcement->fresh()->recipients_count);

        // A retried job (e.g. worker crashed halfway) does not duplicate anything.
        DeliverAnnouncement::dispatchSync($announcement);
        $this->assertDatabaseCount('notifications', 3);
        $this->assertDatabaseMissing('notifications', ['notifiable_id' => $suspended->id]);

        [$access] = $this->login($customers->first());
        $this->bearer($access)->getJson('/api/v1/notifications/unread-count')->assertJsonPath('unread', 1);
        $this->bearer($access)->getJson('/api/v1/notifications')
            ->assertJsonPath('data.0.kind', 'announcement')
            ->assertJsonPath('data.0.title', 'Maintenance on Sunday');
    }
}
