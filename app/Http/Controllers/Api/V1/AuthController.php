<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BankingException;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\AuthSession;
use App\Models\RefreshToken;
use App\Models\RegistrationRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Auth\JwtService;
use App\Services\Auth\PinService;
use App\Services\Auth\TokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Cookie as SymfonyCookie;

/**
 * Token endpoints.
 *
 * Web (header "X-Client: web"): the refresh token lives in an httpOnly, SameSite=Strict
 * cookie scoped to /api/v1/auth. JavaScript can never read it (XSS cannot steal it), and
 * the access token lives only in memory. The custom header doubles as CSRF protection:
 * a cross-site form or <img> cannot set it, and a cross-site fetch with it needs a CORS
 * preflight that this API does not grant.
 *
 * Mobile: both tokens in the JSON body; the app stores the refresh token in the
 * Keychain / Android Keystore.
 */
class AuthController extends Controller
{
    // A real bcrypt hash of a random string: unknown emails still cost one bcrypt check,
    // so response time does not reveal which emails have accounts.
    private const DUMMY_HASH = '$2y$12$9JcwkfJ7I7m2b8yqzJ8m3eQnS6m8oQx5X3cJXq0kq1o2b5t9b8sVa';

    public function __construct(
        private readonly TokenService $tokens,
        private readonly AuditLogger $audit,
    ) {}

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:200'],
            'device_name' => ['nullable', 'string', 'max:120'],
        ]);

        $email = strtolower($data['email']);
        $user = User::query()->where('email', $email)->first();
        $valid = Hash::check($data['password'], $user?->password ?? self::DUMMY_HASH);

        if (! $user || ! $valid) {
            // Someone who knows the password of a PENDING application gets a helpful
            // answer; everyone else gets the same generic message (no enumeration).
            $application = RegistrationRequest::query()
                ->where('email', $email)
                ->where('status', RegistrationRequest::STATUS_PENDING)
                ->first();

            if ($application && Hash::check($data['password'], $application->password_hash)) {
                throw BankingException::forbidden('Your application '.$application->reference.' is still being reviewed. We will email you once your account is open.', 'APPLICATION_PENDING');
            }

            $this->audit->log('auth.login_failed', $user, ['email_hash' => hash('sha256', $email)], $user?->id);
            throw BankingException::unauthenticated('These credentials do not match our records.', 'INVALID_CREDENTIALS');
        }

        if (! $user->isActive()) {
            throw BankingException::forbidden('Your access is suspended. Please contact BankTech support.', 'ACCOUNT_SUSPENDED');
        }

        $client = $this->client($request);
        $pair = $this->tokens->startSession($user, $request, $client, $data['device_name'] ?? $this->deviceName($request));
        $this->audit->log('auth.login', $user, ['session_id' => $pair['session']->id, 'client' => $client], $user->id);

        return $this->tokenResponse($pair, $user, $client);
    }

    public function refresh(Request $request): JsonResponse
    {
        $client = $this->client($request);
        $plain = $client === 'web'
            ? $request->cookie(config('jwt.refresh_cookie'))
            : $request->input('refresh_token');

        if (! is_string($plain) || $plain === '') {
            return $this->authError('No session.', 'REFRESH_MISSING', $client);
        }

        try {
            $pair = $this->tokens->refresh($plain, $request);
        } catch (BankingException $e) {
            if ($e->status === 401) {
                return $this->authError($e->getMessage(), $e->errorCode, $client);
            }
            throw $e;
        }

        return $this->tokenResponse($pair, $pair['session']->user, $client);
    }

    /** Works with the access token, or with only the refresh token (expired access token). */
    public function logout(Request $request): Response
    {
        $session = auth('api')->check() ? $request->attributes->get('auth_session') : null;

        if (! $session) {
            $plain = $this->client($request) === 'web'
                ? $request->cookie(config('jwt.refresh_cookie'))
                : $request->input('refresh_token');

            if (is_string($plain) && $plain !== '') {
                $sessionId = RefreshToken::query()->where('token_hash', hash('sha256', $plain))->value('session_id');
                $session = $sessionId ? AuthSession::query()->find($sessionId) : null;
            }
        }

        if ($session) {
            $session->revoke('logout');
            $this->audit->log('auth.logout', $session, [], $session->user_id);
        }

        return response()->noContent()->withCookie($this->forgetCookie());
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'data' => new UserResource($user),
            'unread_notifications' => $user->unreadNotifications()->count(),
        ]);
    }

    /**
     * Step-up: re-enter the PIN to get a single-use, 5-minute action token for ONE
     * sensitive operation (send money, add payee, show card details).
     */
    public function stepUp(Request $request, PinService $pins, JwtService $jwt): JsonResponse
    {
        $data = $request->validate([
            'pin' => ['required', 'digits:6'],
            'scope' => ['required', Rule::in(config('jwt.action_scopes'))],
        ]);

        $user = $request->user();
        $pins->verify($user, $data['pin']);

        [$token, $ttl] = $jwt->issueActionToken($user, $request->attributes->get('auth_session')->id, $data['scope']);
        $this->audit->log('auth.step_up', $user, ['scope' => $data['scope']]);

        return response()->json(['action_token' => $token, 'expires_in' => $ttl, 'scope' => $data['scope']]);
    }

    // ------------------------------------------------------------------ helpers

    private function client(Request $request): string
    {
        return $request->header('X-Client') === 'web' ? 'web' : 'mobile';
    }

    private function tokenResponse(array $pair, User $user, string $client): JsonResponse
    {
        $body = [
            'access_token' => $pair['access_token'],
            'token_type' => 'Bearer',
            'expires_in' => $pair['expires_in'],
            'user' => new UserResource($user),
        ];

        if ($client !== 'web') {
            $body['refresh_token'] = $pair['refresh_token'];
            $body['refresh_expires_at'] = $pair['session']->expires_at->toIso8601String();

            return response()->json($body);
        }

        $minutes = (int) ceil(now()->diffInSeconds($pair['session']->expires_at, true) / 60);

        return response()->json($body)->withCookie(Cookie::make(
            config('jwt.refresh_cookie'),
            $pair['refresh_token'],
            $minutes,
            config('jwt.refresh_cookie_path'),
            null,
            request()->isSecure(),
            true,                       // httpOnly: invisible to JavaScript
            false,
            SymfonyCookie::SAMESITE_STRICT,
        ));
    }

    private function authError(string $message, string $code, string $client): JsonResponse
    {
        $response = response()->json(['message' => $message, 'code' => $code], 401);

        return $client === 'web' ? $response->withCookie($this->forgetCookie()) : $response;
    }

    private function forgetCookie(): SymfonyCookie
    {
        return Cookie::forget(config('jwt.refresh_cookie'), config('jwt.refresh_cookie_path'));
    }

    private function deviceName(Request $request): string
    {
        $ua = (string) $request->userAgent();

        $browser = match (true) {
            str_contains($ua, 'Edg/') => 'Edge',
            str_contains($ua, 'OPR/') => 'Opera',
            str_contains($ua, 'Chrome/') => 'Chrome',
            str_contains($ua, 'Firefox/') => 'Firefox',
            str_contains($ua, 'Safari/') => 'Safari',
            default => 'Unknown client',
        };

        $os = match (true) {
            str_contains($ua, 'Windows') => 'Windows',
            str_contains($ua, 'Android') => 'Android',
            str_contains($ua, 'iPhone'), str_contains($ua, 'iPad') => 'iOS',
            str_contains($ua, 'Mac OS') => 'macOS',
            str_contains($ua, 'Linux') => 'Linux',
            default => null,
        };

        return $os ? "{$browser} on {$os}" : $browser;
    }
}
