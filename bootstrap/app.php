<?php

use App\Exceptions\BankingException;
use App\Http\Controllers\Api\V1\PublicController;
use App\Http\Middleware\EnsureRole;
use App\Http\Middleware\RequireStepUp;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        // Public JWT verification keys (RFC 7517). Registered outside the "web" group:
        // stateless, no session cookie, cacheable by API gateways and other services.
        then: fn () => Route::get('/.well-known/jwks.json', [PublicController::class, 'jwks']),
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->append(SecurityHeaders::class);

        $middleware->alias([
            'role' => EnsureRole::class,
            'step-up' => RequireStepUp::class,
        ]);

        // API guests get a JSON 401, the SPA's own router handles /login.
        $middleware->redirectGuestsTo(fn (Request $request) => $request->is('api/*') ? null : '/login');
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $isApi = fn (Request $request) => $request->is('api/*') || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($isApi);

        // Never report expected business outcomes (insufficient funds ...) as errors.
        $exceptions->dontReport([BankingException::class]);

        // Every API error has the same shape: { message, code, [errors], [context] }.
        $exceptions->render(fn (BankingException $e) => response()->json(array_filter([
            'message' => $e->getMessage(),
            'code' => $e->errorCode,
            'context' => $e->context ?: null,
        ]), $e->status));

        $exceptions->render(fn (ValidationException $e, Request $request) => $isApi($request)
            ? response()->json([
                'message' => $e->getMessage(),
                'code' => 'VALIDATION_FAILED',
                'errors' => $e->errors(),
            ], $e->status)
            : null);

        $exceptions->render(fn (AuthenticationException $e, Request $request) => $isApi($request)
            ? response()->json(['message' => 'Unauthenticated.', 'code' => 'UNAUTHENTICATED'], 401)
            : null);

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($isApi) {
            if (! $isApi($request)) {
                return null;
            }

            $status = $e->getStatusCode();
            [$code, $message] = match ($status) {
                403 => ['FORBIDDEN', 'You are not allowed to do this.'],
                404 => ['NOT_FOUND', 'Not found.'],
                405 => ['METHOD_NOT_ALLOWED', 'Method not allowed.'],
                413 => ['PAYLOAD_TOO_LARGE', 'The upload is too large.'],
                429 => ['RATE_LIMITED', 'Too many requests. Please slow down.'],
                default => ['HTTP_'.$status, $e->getMessage() ?: 'Request failed.'],
            };

            return response()->json(['message' => $message, 'code' => $code], $status, $e->getHeaders());
        });
    })->create();
