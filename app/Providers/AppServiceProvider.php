<?php

namespace App\Providers;

use App\Console\Commands\GenerateJwtKeys;
use App\Exceptions\BankingException;
use App\Models\AuthSession;
use App\Services\Auth\JwtService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // One instance per request/worker: keys are parsed from disk once.
        $this->app->singleton(JwtService::class);
    }

    public function boot(): void
    {
        $this->commands([GenerateJwtKeys::class]);

        // N+1 detector: every lazy-loaded relation is logged outside production, so
        // missing eager loads show up during development instead of under load.
        Model::preventLazyLoading(! $this->app->isProduction());
        Model::handleLazyLoadingViolationUsing(function (Model $model, string $relation) {
            Log::channel('single')->debug('Lazy loading '.$model::class."::{$relation}");
        });

        $this->registerJwtGuard();
        $this->registerRateLimiters();
    }

    /**
     * auth:api = verify the Bearer access JWT (RS256 signature by kid, exp, iss, aud,
     * typ=access), then check the session ("sid") is still live. That one lookup is
     * what makes logout / "sign out other devices" / theft response take effect
     * immediately, instead of when the 15-minute token happens to expire.
     */
    private function registerJwtGuard(): void
    {
        Auth::viaRequest('jwt', function (Request $request) {
            $token = $request->bearerToken();
            if (! $token) {
                return null;
            }

            try {
                $claims = app(JwtService::class)->decode($token, 'access');
            } catch (BankingException) {
                return null;
            }

            $session = AuthSession::query()->with('user')->find($claims->sid);

            if (! $session || ! $session->isUsable() || $session->user_id !== $claims->sub) {
                return null;
            }

            $user = $session->user;
            if (! $user || ! $user->isActive()) {
                return null;
            }

            $request->attributes->set('auth_session', $session);
            $request->attributes->set('jwt', $claims);

            return $user;
        });
    }

    private function registerRateLimiters(): void
    {
        // Brute-force protection: per email+IP (one account) and per IP (spraying).
        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by(strtolower((string) $request->input('email')).'|'.$request->ip()),
            Limit::perMinute(20)->by('ip:'.$request->ip()),
        ]);

        RateLimiter::for('refresh', fn (Request $request) => Limit::perMinute(30)->by($request->ip()));

        RateLimiter::for('step-up', fn (Request $request) => Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()));

        RateLimiter::for('registration', fn (Request $request) => Limit::perHour(5)->by($request->ip()));

        RateLimiter::for('contact', fn (Request $request) => Limit::perHour(10)->by($request->ip()));

        RateLimiter::for('payments', fn (Request $request) => Limit::perMinute(20)->by($request->user()?->id ?: $request->ip()));

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(180)->by($request->user()?->id ?: $request->ip()));
    }
}
