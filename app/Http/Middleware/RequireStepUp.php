<?php

namespace App\Http\Middleware;

use App\Exceptions\BankingException;
use App\Services\Auth\JwtService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Usage: ->middleware('step-up:payment')
 *
 * Requires "X-Action-Token": a 5-minute JWT minted by POST /auth/step-up after the
 * PIN was re-entered. It must be for this user, this session and this scope. The
 * token is only VERIFIED here; it is BURNT (single use) inside the action's own DB
 * transaction by ActionTokenService::consume().
 *
 * Failures are 403, never 401: a 401 would make the client think its access token
 * expired and start a refresh loop.
 */
class RequireStepUp
{
    public function __construct(private readonly JwtService $jwt) {}

    public function handle(Request $request, Closure $next, string $scope): Response
    {
        $token = $request->header('X-Action-Token');
        if (! $token) {
            throw BankingException::forbidden('Confirm this action with your PIN.', 'STEP_UP_REQUIRED');
        }

        try {
            $claims = $this->jwt->decode($token, 'action');
        } catch (BankingException) {
            throw BankingException::forbidden('Your PIN confirmation expired. Confirm with your PIN again.', 'STEP_UP_INVALID');
        }

        $session = $request->attributes->get('auth_session');

        if (($claims->scope ?? null) !== $scope
            || $claims->sub !== $request->user()?->id
            || $claims->sid !== $session?->id) {
            throw BankingException::forbidden('This PIN confirmation is not valid for this action.', 'STEP_UP_INVALID');
        }

        $request->attributes->set('action_claims', $claims);

        return $next($request);
    }
}
