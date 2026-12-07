<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * A business-rule failure. Rendered as JSON { message, code } with a stable,
 * machine-readable code that the web and mobile clients switch on (never on the
 * human message, which may change or be translated).
 */
class BankingException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $errorCode,
        public readonly int $status = 422,
        public readonly array $context = [],
    ) {
        parent::__construct($message);
    }

    public static function insufficientFunds(int $availableMinor, int $requiredMinor): self
    {
        return new self('Insufficient funds for this payment including fees.', 'INSUFFICIENT_FUNDS', 422, [
            'available_minor' => $availableMinor,
            'required_minor' => $requiredMinor,
        ]);
    }

    public static function accountNotActive(): self
    {
        return new self('This account is not active.', 'ACCOUNT_NOT_ACTIVE', 422);
    }

    public static function invalidTransition(string $from, string $to): self
    {
        return new self("A {$from} transaction cannot be {$to}.", 'INVALID_STATE', 409);
    }

    public static function limitExceeded(string $message): self
    {
        return new self($message, 'LIMIT_EXCEEDED', 422);
    }

    public static function forbidden(string $message, string $code = 'FORBIDDEN'): self
    {
        return new self($message, $code, 403);
    }

    public static function conflict(string $message, string $code = 'CONFLICT'): self
    {
        return new self($message, $code, 409);
    }

    public static function unauthenticated(string $message, string $code = 'UNAUTHENTICATED'): self
    {
        return new self($message, $code, 401);
    }
}
