<?php

namespace App\Services\Auth;

use App\Exceptions\BankingException;
use App\Models\AuthSession;
use App\Models\User;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Str;
use OpenSSLAsymmetricKey;
use RuntimeException;
use Throwable;

/**
 * Issues and verifies RS256 JWTs.
 *
 * - Every token carries "kid" (key id) in its header: the RFC 7638 thumbprint of the
 *   public key that verifies it. After a key rotation the old public key stays in
 *   retired/, so the verifier picks the right key by kid and nothing breaks.
 * - Two token types, never interchangeable ("typ" claim is checked):
 *     access: 15 min, sent as "Authorization: Bearer" on every API call
 *     action: 5 min, single use, minted after PIN re-entry, unlocks ONE sensitive action
 * - Refresh tokens are NOT JWTs: they are opaque random strings stored hashed in the
 *   database, because they must be revocable and single-use (see TokenService).
 */
class JwtService
{
    private ?OpenSSLAsymmetricKey $privateKey = null;

    /** @var array<string, string>|null kid => public key PEM */
    private ?array $publicKeys = null;

    private ?string $currentKid = null;

    /** @return array{0: string, 1: int} [jwt, ttl seconds] */
    public function issueAccessToken(User $user, AuthSession $session): array
    {
        $ttl = (int) config('jwt.access_ttl');

        return [$this->sign([
            'sub' => $user->id,
            'sid' => $session->id,
            'role' => $user->role,
            'typ' => 'access',
        ], $ttl), $ttl];
    }

    /** @return array{0: string, 1: int} [jwt, ttl seconds] */
    public function issueActionToken(User $user, string $sessionId, string $scope): array
    {
        $ttl = (int) config('jwt.action_ttl');

        return [$this->sign([
            'sub' => $user->id,
            'sid' => $sessionId,
            'scope' => $scope,
            'typ' => 'action',
        ], $ttl), $ttl];
    }

    /**
     * Verifies signature (by kid), exp/nbf/iat with leeway, issuer, audience and type.
     */
    public function decode(string $jwt, string $expectedType): object
    {
        $keys = [];
        foreach ($this->publicKeys() as $kid => $pem) {
            $keys[$kid] = new Key($pem, config('jwt.algorithm'));
        }

        JWT::$leeway = (int) config('jwt.leeway');

        try {
            $claims = JWT::decode($jwt, $keys);
        } catch (ExpiredException) {
            throw BankingException::unauthenticated('The token has expired.', 'TOKEN_EXPIRED');
        } catch (Throwable) {
            throw BankingException::unauthenticated('The token is invalid.', 'TOKEN_INVALID');
        }

        $audience = is_array($claims->aud ?? null) ? $claims->aud : [$claims->aud ?? null];

        if (($claims->iss ?? null) !== config('jwt.issuer')
            || ! in_array(config('jwt.audience'), $audience, true)
            || ($claims->typ ?? null) !== $expectedType
            || empty($claims->sub) || empty($claims->sid) || empty($claims->jti)) {
            throw BankingException::unauthenticated('The token is invalid.', 'TOKEN_INVALID');
        }

        return $claims;
    }

    /** JSON Web Key Set (RFC 7517) with every key that may still verify a live token. */
    public function jwks(): array
    {
        $keys = [];
        foreach ($this->publicKeys() as $kid => $pem) {
            $details = openssl_pkey_get_details(openssl_pkey_get_public($pem));
            $keys[] = [
                'kty' => 'RSA',
                'use' => 'sig',
                'alg' => config('jwt.algorithm'),
                'kid' => $kid,
                'n' => self::base64url($details['rsa']['n']),
                'e' => self::base64url($details['rsa']['e']),
            ];
        }

        return ['keys' => $keys];
    }

    public function currentKid(): string
    {
        $this->publicKeys();

        return $this->currentKid;
    }

    private function sign(array $claims, int $ttl): string
    {
        $now = time();

        $payload = [
            'iss' => config('jwt.issuer'),
            'aud' => config('jwt.audience'),
            'iat' => $now,
            'nbf' => $now,
            'exp' => $now + $ttl,
            'jti' => (string) Str::ulid(),
        ] + $claims;

        return JWT::encode($payload, $this->privateKey(), config('jwt.algorithm'), $this->currentKid());
    }

    private function privateKey(): OpenSSLAsymmetricKey
    {
        if ($this->privateKey) {
            return $this->privateKey;
        }

        $path = self::keysPath().DIRECTORY_SEPARATOR.'private.pem';
        if (! is_file($path)) {
            throw new RuntimeException('JWT private key missing. Run: php artisan jwt:keys');
        }

        $key = openssl_pkey_get_private(file_get_contents($path), config('jwt.passphrase'));
        if ($key === false) {
            throw new RuntimeException('Cannot read the JWT private key (wrong JWT_PASSPHRASE?).');
        }

        return $this->privateKey = $key;
    }

    /** @return array<string, string> */
    private function publicKeys(): array
    {
        if ($this->publicKeys !== null) {
            return $this->publicKeys;
        }

        $dir = self::keysPath();
        $current = $dir.DIRECTORY_SEPARATOR.'public.pem';
        if (! is_file($current)) {
            throw new RuntimeException('JWT public key missing. Run: php artisan jwt:keys');
        }

        $pem = file_get_contents($current);
        $this->currentKid = self::thumbprint($pem);
        $keys = [$this->currentKid => $pem];

        foreach (glob($dir.DIRECTORY_SEPARATOR.'retired'.DIRECTORY_SEPARATOR.'*.pem') ?: [] as $file) {
            $keys[basename($file, '.pem')] = file_get_contents($file);
        }

        return $this->publicKeys = $keys;
    }

    /** RFC 7638 JWK thumbprint: SHA-256 over the canonical {"e","kty","n"} JSON. */
    public static function thumbprint(string $publicPem): string
    {
        $details = openssl_pkey_get_details(openssl_pkey_get_public($publicPem));
        $json = sprintf(
            '{"e":"%s","kty":"RSA","n":"%s"}',
            self::base64url($details['rsa']['e']),
            self::base64url($details['rsa']['n']),
        );

        return self::base64url(hash('sha256', $json, true));
    }

    public static function keysPath(): string
    {
        $path = (string) config('jwt.keys_path');

        $isAbsolute = str_starts_with($path, '/') || str_starts_with($path, '\\')
            || preg_match('/^[A-Za-z]:[\\\\\/]/', $path) === 1;

        $full = $isAbsolute ? $path : base_path($path);

        return rtrim(str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $full), DIRECTORY_SEPARATOR);
    }

    private static function base64url(string $binary): string
    {
        return rtrim(strtr(base64_encode($binary), '+/', '-_'), '=');
    }
}
