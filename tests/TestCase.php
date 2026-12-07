<?php

namespace Tests;

use App\Models\Account;
use App\Models\User;
use App\Services\Auth\JwtService;
use App\Services\RegistrationService;
use Database\Seeders\CoreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Artisan;

abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected string $seeder = CoreSeeder::class;

    protected function setUp(): void
    {
        parent::setUp();

        // One RSA key pair for the whole suite (generation is the slow part).
        if (! is_file(JwtService::keysPath().DIRECTORY_SEPARATOR.'private.pem')) {
            Artisan::call('jwt:keys', ['--bits' => 2048]);
        }
    }

    /**
     * Each simulated request must authenticate from scratch, like a real one: the
     * request guard caches the resolved user for the app's lifetime, and one test
     * reuses one app instance for many requests.
     */
    public function call($method, $uri, $parameters = [], $cookies = [], $files = [], $server = [], $content = null)
    {
        $this->app['auth']->forgetGuards();

        return parent::call($method, $uri, $parameters, $cookies, $files, $server, $content);
    }

    /** A customer with a funded EUR account and PIN 482915. */
    protected function customer(int $balanceMinor = 0, array $attributes = []): User
    {
        $user = User::factory()->withPin()->create($attributes);
        $admin = User::query()->where('role', 'admin')->first() ?? User::factory()->admin()->create();
        $account = app(RegistrationService::class)->openAccount($user, $admin, 'Main account');

        if ($balanceMinor > 0) {
            app(\App\Services\Banking\PaymentService::class)->deposit($account, $balanceMinor, ['sender_name' => 'Test'], $admin);
        }

        return $user->fresh();
    }

    protected function admin(): User
    {
        return User::query()->where('role', 'admin')->first() ?? User::factory()->admin()->create();
    }

    protected function mainAccount(User $user): Account
    {
        return $user->accounts()->orderBy('created_at')->firstOrFail()->fresh();
    }

    /** Logs in through the real endpoint (mobile mode) and returns [access, refresh]. */
    protected function login(User $user, string $password = 'Password#2026'): array
    {
        $response = $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => $password])
            ->assertOk();

        return [$response->json('access_token'), $response->json('refresh_token')];
    }

    protected function bearer(string $token): static
    {
        return $this->withHeader('Authorization', 'Bearer '.$token);
    }

    protected function stepUp(string $access, string $scope, string $pin = '482915'): string
    {
        return $this->bearer($access)
            ->postJson('/api/v1/auth/step-up', ['pin' => $pin, 'scope' => $scope])
            ->assertOk()
            ->json('action_token');
    }
}
