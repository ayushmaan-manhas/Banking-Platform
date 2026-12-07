<?php

namespace Tests\Feature;

use App\Models\AuthSession;
use App\Models\User;
use Firebase\JWT\JWT;

class AuthTest extends \Tests\TestCase
{
    public function test_login_issues_an_rs256_access_token_whose_kid_is_published_in_the_jwks(): void
    {
        $user = $this->customer();
        [$access, $refresh] = $this->login($user);

        $this->assertNotEmpty($refresh);
        $header = json_decode(JWT::urlsafeB64Decode(explode('.', $access)[0]), true);
        $this->assertSame('RS256', $header['alg']);

        $jwks = $this->getJson('/.well-known/jwks.json')->assertOk()->json('keys');
        $this->assertContains($header['kid'], array_column($jwks, 'kid'));
        $this->assertArrayNotHasKey('d', $jwks[0], 'JWKS must never contain private key material');

        $this->bearer($access)->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', $user->email)
            ->assertJsonMissingPath('data.password');
    }

    public function test_wrong_password_and_unknown_email_get_the_same_answer(): void
    {
        $user = $this->customer();

        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'wrong'])
            ->assertStatus(401)->assertJsonPath('code', 'INVALID_CREDENTIALS');
        $this->postJson('/api/v1/auth/login', ['email' => 'nobody@example.com', 'password' => 'wrong'])
            ->assertStatus(401)->assertJsonPath('code', 'INVALID_CREDENTIALS');
    }

    public function test_suspended_customers_cannot_sign_in(): void
    {
        $user = $this->customer(0, ['status' => User::STATUS_SUSPENDED]);

        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'Password#2026'])
            ->assertStatus(403)->assertJsonPath('code', 'ACCOUNT_SUSPENDED');
    }

    public function test_web_clients_get_the_refresh_token_only_as_an_http_only_cookie(): void
    {
        $user = $this->customer();

        $response = $this->withHeader('X-Client', 'web')
            ->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'Password#2026'])
            ->assertOk()
            ->assertJsonMissingPath('refresh_token');

        $cookie = $response->getCookie(config('jwt.refresh_cookie'), false);
        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame('strict', $cookie->getSameSite());
        $this->assertSame('/api/v1/auth', $cookie->getPath());
    }

    public function test_refresh_rotates_and_reusing_an_old_token_revokes_the_whole_session(): void
    {
        $user = $this->customer();
        [, $refresh1] = $this->login($user);

        $second = $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $refresh1])->assertOk();
        $refresh2 = $second->json('refresh_token');
        $access2 = $second->json('access_token');
        $this->assertNotSame($refresh1, $refresh2);

        // An attacker replays the stolen first token after the grace window...
        $this->travel(config('jwt.refresh_reuse_grace') + 5)->seconds();
        $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $refresh1])
            ->assertStatus(401)->assertJsonPath('code', 'REFRESH_REUSED');

        // ...so every token of that session is dead, including the legitimate newest ones.
        $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $refresh2])
            ->assertStatus(401)->assertJsonPath('code', 'SESSION_ENDED');
        $this->bearer($access2)->getJson('/api/v1/auth/me')->assertStatus(401);

        $this->assertSame('refresh_token_reuse', AuthSession::query()->first()->revoke_reason);
    }

    public function test_concurrent_refresh_within_the_grace_window_is_a_race_not_theft(): void
    {
        $user = $this->customer();
        [, $refresh1] = $this->login($user);

        $refresh2 = $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $refresh1])->json('refresh_token');

        $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $refresh1])
            ->assertStatus(409)->assertJsonPath('code', 'REFRESH_RACE');

        // The session survived: the newest token still works.
        $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $refresh2])->assertOk();
    }

    public function test_logout_kills_the_access_token_immediately(): void
    {
        $user = $this->customer();
        [$access] = $this->login($user);

        $this->bearer($access)->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->bearer($access)->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_tampered_and_wrong_type_tokens_are_rejected(): void
    {
        $user = $this->customer();
        [$access] = $this->login($user);

        // Flip the payload (role escalation attempt) without re-signing.
        [$h, $p, $s] = explode('.', $access);
        $claims = json_decode(JWT::urlsafeB64Decode($p), true);
        $claims['role'] = 'admin';
        $forged = $h.'.'.JWT::urlsafeB64Encode(json_encode($claims)).'.'.$s;
        $this->bearer($forged)->getJson('/api/v1/auth/me')->assertStatus(401);

        // "alg": "none" attack.
        $none = JWT::urlsafeB64Encode('{"alg":"none","typ":"JWT"}').'.'.$p.'.';
        $this->bearer($none)->getJson('/api/v1/auth/me')->assertStatus(401);

        // An action token is not an access token.
        $action = $this->stepUp($access, 'payment');
        $this->bearer($action)->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_five_wrong_pins_lock_step_up(): void
    {
        $user = $this->customer();
        [$access] = $this->login($user);

        for ($i = 1; $i <= 4; $i++) {
            $this->bearer($access)->postJson('/api/v1/auth/step-up', ['pin' => '000001', 'scope' => 'payment'])
                ->assertStatus(422)->assertJsonPath('code', 'PIN_INVALID');
        }

        $this->bearer($access)->postJson('/api/v1/auth/step-up', ['pin' => '000001', 'scope' => 'payment'])
            ->assertStatus(423)->assertJsonPath('code', 'PIN_LOCKED');

        // Even the right PIN is refused while locked.
        $this->bearer($access)->postJson('/api/v1/auth/step-up', ['pin' => '482915', 'scope' => 'payment'])
            ->assertStatus(423);
    }

    public function test_password_change_signs_out_other_devices(): void
    {
        $user = $this->customer();
        [$phone] = $this->login($user);
        [$laptop] = $this->login($user);

        $this->bearer($laptop)->putJson('/api/v1/profile/password', [
            'current_password' => 'Password#2026',
            'password' => 'NewPassword#2027',
            'password_confirmation' => 'NewPassword#2027',
        ])->assertOk()->assertJsonPath('sessions_ended', 1);

        $this->bearer($phone)->getJson('/api/v1/auth/me')->assertStatus(401);
        $this->bearer($laptop)->getJson('/api/v1/auth/me')->assertOk();
    }

    public function test_customers_cannot_reach_admin_endpoints(): void
    {
        [$access] = $this->login($this->customer());

        $this->bearer($access)->getJson('/api/v1/admin/dashboard')
            ->assertStatus(403)->assertJsonPath('code', 'FORBIDDEN');
    }
}
