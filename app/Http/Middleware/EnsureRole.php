<?php

namespace App\Http\Middleware;

use App\Exceptions\BankingException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Usage: ->middleware('role:admin') */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        if (! in_array($request->user()?->role, $roles, true)) {
            throw BankingException::forbidden('You do not have access to this area.');
        }

        return $next($request);
    }
}
