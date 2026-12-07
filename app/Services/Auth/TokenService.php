<?php

namespace App\Services\Auth;

use App\Exceptions\BankingException;
use App\Models\AuthSession;
use App\Models\RefreshToken;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Sessions and refresh-token rotation.
 *
 * login   -> new auth_session + access JWT + refresh token #1
 * refresh -> refresh token #n is marked used, #n+1 issued (rotation)
 *            #n presented AGAIN later => it was stolen/copied => revoke the session
 * logout  -> session revoked; its access JWTs die on the next request (sid check)
 *
 * Timeouts: a session ends after refresh_ttl (absolute, 30 days) or when a refresh
 * token goes unused for refresh_idle_ttl (idle, 7 days), whichever is first.
 */
class TokenService
{
    public function __construct(
        private readonly JwtService $jwt,
        private readonly AuditLogger $audit,
    ) {}

    /** @return array{access_token: string, expires_in: int, refresh_token: string, session: AuthSession} */
    public function startSession(User $user, Request $request, string $client, ?string $deviceName): array
    {
        $session = DB::transaction(function () use ($user, $request, $client, $deviceName) {
            $session = $user->authSessions()->create([
                'client' => $client,
                'device_name' => $deviceName ? mb_substr($deviceName, 0, 120) : null,
                'ip_address' => $request->ip(),
                'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
                'last_used_at' => now(),
                'expires_at' => now()->addSeconds((int) config('jwt.refresh_ttl')),
            ]);

            $user->forceFill(['last_login_at' => now(), 'last_login_ip' => $request->ip()])->save();

            return $session;
        });

        return $this->issuePair($user, $session);
    }

    /** @return array{access_token: string, expires_in: int, refresh_token: string, session: AuthSession} */
    public function refresh(string $plainToken, Request $request): array
    {
        $outcome = DB::transaction(function () use ($plainToken, $request) {
            // Row lock: two concurrent refreshes with the same token are serialised;
            // the second one sees used_at set and is handled below.
            $token = RefreshToken::query()
                ->where('token_hash', hash('sha256', $plainToken))
                ->lockForUpdate()
                ->first();

            if (! $token) {
                return ['error' => 'invalid'];
            }

            $session = AuthSession::query()->lockForUpdate()->find($token->session_id);

            if (! $session || ! $session->isUsable()) {
                return ['error' => 'session'];
            }

            if ($token->used_at !== null) {
                if ($token->used_at->diffInSeconds(now(), true) <= (int) config('jwt.refresh_reuse_grace')) {
                    return ['error' => 'race'];
                }

                // Reuse after rotation: someone holds a copy of an old token. We cannot
                // tell the thief from the owner, so the whole session (token family) ends.
                $session->revoke('refresh_token_reuse');
                $this->audit->log('security.refresh_token_reuse', $session->user, [
                    'session_id' => $session->id,
                    'ip_address' => $request->ip(),
                ], $session->user_id);

                return ['error' => 'reuse'];
            }

            if ($token->expires_at->isPast()) {
                return ['error' => 'expired'];
            }

            $user = $session->user;
            if (! $user || ! $user->isActive()) {
                $session->revoke('user_inactive');

                return ['error' => 'session'];
            }

            $token->forceFill(['used_at' => now()])->save();
            $session->forceFill(['last_used_at' => now(), 'ip_address' => $request->ip()])->save();

            return ['user' => $user, 'session' => $session];
        });

        // Thrown after the transaction so the reuse revocation above is committed.
        match ($outcome['error'] ?? null) {
            'invalid' => throw BankingException::unauthenticated('Invalid refresh token.', 'REFRESH_INVALID'),
            'session' => throw BankingException::unauthenticated('This session has ended. Please sign in again.', 'SESSION_ENDED'),
            'expired' => throw BankingException::unauthenticated('Your session expired after inactivity. Please sign in again.', 'SESSION_EXPIRED'),
            'reuse' => throw BankingException::unauthenticated('This session was ended for your security. Please sign in again.', 'REFRESH_REUSED'),
            'race' => throw BankingException::conflict('This token was just rotated by another request. Retry with the newest token.', 'REFRESH_RACE'),
            default => null,
        };

        return $this->issuePair($outcome['user'], $outcome['session']);
    }

    public function revokeAllForUser(User $user, string $reason, ?string $exceptSessionId = null): int
    {
        return $user->authSessions()
            ->whereNull('revoked_at')
            ->when($exceptSessionId, fn ($q) => $q->whereKeyNot($exceptSessionId))
            ->update(['revoked_at' => now(), 'revoke_reason' => $reason]);
    }

    private function issuePair(User $user, AuthSession $session): array
    {
        $plain = bin2hex(random_bytes(32)); // 256 bits of entropy

        $session->refreshTokens()->create([
            'token_hash' => hash('sha256', $plain),
            'expires_at' => min(
                now()->addSeconds((int) config('jwt.refresh_idle_ttl', 604800)),
                $session->expires_at,
            ),
        ]);

        [$access, $ttl] = $this->jwt->issueAccessToken($user, $session);

        return [
            'access_token' => $access,
            'expires_in' => $ttl,
            'refresh_token' => $plain,
            'session' => $session,
        ];
    }
}
