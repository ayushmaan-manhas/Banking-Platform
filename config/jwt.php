<?php

return [
    /*
    | RS256: tokens are signed with the RSA PRIVATE key (only this API holds it) and
    | verified with the PUBLIC key, which is published at /.well-known/jwks.json.
    | Other services (or the mobile app) can verify tokens without ever being able to
    | mint one, which is the advantage over HS256's single shared secret.
    |
    | Layout of keys_path (created by `php artisan jwt:keys`):
    |   private.pem          current signing key (optionally passphrase-encrypted)
    |   public.pem           current verification key
    |   retired/<kid>.pem    old public keys kept after `jwt:keys --rotate`, so tokens
    |                        signed before a rotation stay valid until they expire
    */
    'keys_path' => env('JWT_KEYS_PATH', 'storage/jwt'),
    'passphrase' => env('JWT_PASSPHRASE') ?: null,
    'algorithm' => 'RS256',
    'key_bits' => 3072,

    'issuer' => env('JWT_ISSUER', env('APP_URL', 'http://localhost')),
    'audience' => env('JWT_AUDIENCE', 'banktech-api'),

    // Seconds.
    'access_ttl' => (int) env('JWT_ACCESS_TTL', 900),        // 15 minutes
    'refresh_ttl' => (int) env('JWT_REFRESH_TTL', 2592000),  // 30 days: absolute session lifetime
    'refresh_idle_ttl' => (int) env('JWT_REFRESH_IDLE_TTL', 604800), // 7 days unused => session ends
    'action_ttl' => (int) env('JWT_ACTION_TTL', 300),        // 5 minutes
    'leeway' => 30,                                          // clock skew tolerance

    // A used refresh token presented again within this window is treated as a benign
    // race (two browser tabs refreshing at once) instead of theft: answered with 409,
    // the session is NOT revoked. Outside the window it is reuse => revoke the session.
    'refresh_reuse_grace' => 20,

    // Web clients get the refresh token in this httpOnly cookie, scoped to the auth
    // endpoints only; mobile clients get it in the JSON body and keep it in the
    // platform keystore.
    'refresh_cookie' => 'bt_refresh',
    'refresh_cookie_path' => '/api/v1/auth',

    // What a step-up action token can unlock. One PIN entry => one action.
    'action_scopes' => ['payment', 'payee', 'card_reveal'],

    'pin' => [
        'max_attempts' => 5,
        'lock_minutes' => 15,
    ],
];
