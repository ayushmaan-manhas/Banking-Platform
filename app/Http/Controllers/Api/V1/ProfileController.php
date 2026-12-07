<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BankingException;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Rules\StrongPin;
use App\Services\AuditLogger;
use App\Services\Auth\PinService;
use App\Services\Auth\TokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

/** Self-service security for customers and admins alike. */
class ProfileController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    /** Name, email, date of birth and nationality were verified at KYC: not editable here. */
    public function update(Request $request): UserResource
    {
        $data = $request->validate([
            'phone' => ['sometimes', 'regex:/^\+[1-9]\d{7,14}$/'],
            'street' => ['sometimes', 'string', 'max:160'],
            'postal_code' => ['sometimes', 'string', 'max:16'],
            'city' => ['sometimes', 'string', 'max:80'],
        ], ['phone.regex' => 'Use international format, e.g. +49 151 2345 6789.']);

        $user = $request->user();
        $user->forceFill($data)->save();
        $this->audit->log('profile.updated', $user, ['fields' => array_keys($data)]);

        return new UserResource($user);
    }

    public function password(Request $request, TokenService $tokens): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', 'different:current_password', Password::min(10)->mixedCase()->numbers()->symbols()],
        ]);

        $user = $request->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            throw new BankingException('Your current password is incorrect.', 'PASSWORD_INVALID');
        }

        $user->forceFill(['password' => $data['password']])->save();

        // A password change ends every other session: if it was changed because it
        // leaked, the attacker's sessions must die with it.
        $ended = $tokens->revokeAllForUser($user, 'password_changed', $request->attributes->get('auth_session')->id);
        $this->audit->log('security.password_changed', $user, ['sessions_ended' => $ended]);

        return response()->json(['message' => 'Password changed. Other devices were signed out.', 'sessions_ended' => $ended]);
    }

    /** First PIN: confirm with the password. Changing it: confirm with the current PIN. */
    public function pin(Request $request, PinService $pins): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'pin' => ['required', 'confirmed', new StrongPin($user->date_of_birth)],
            'current_pin' => [$user->hasPin() ? 'required' : 'prohibited', 'nullable', 'digits:6'],
            'password' => [$user->hasPin() ? 'prohibited' : 'required', 'nullable', 'string'],
        ]);

        if ($user->hasPin()) {
            $pins->verify($user, $data['current_pin']);
        } elseif (! Hash::check($data['password'], $user->password)) {
            throw new BankingException('Your password is incorrect.', 'PASSWORD_INVALID');
        }

        $first = ! $user->hasPin();
        $pins->set($user, $data['pin']);
        $this->audit->log($first ? 'security.pin_set' : 'security.pin_changed', $user);

        return response()->json(['message' => $first ? 'PIN created.' : 'PIN changed.', 'data' => new UserResource($user)]);
    }

    public function sessions(Request $request): JsonResponse
    {
        $current = $request->attributes->get('auth_session')->id;

        $sessions = $request->user()->authSessions()->active()->latest('last_used_at')->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'client' => $s->client,
                'device_name' => $s->device_name,
                'ip_address' => $s->ip_address,
                'last_used_at' => $s->last_used_at?->toIso8601String(),
                'created_at' => $s->created_at?->toIso8601String(),
                'expires_at' => $s->expires_at->toIso8601String(),
                'current' => $s->id === $current,
            ]);

        return response()->json(['data' => $sessions]);
    }

    public function revokeSession(Request $request, string $id): JsonResponse
    {
        $session = $request->user()->authSessions()->findOrFail($id);
        $session->revoke('user_revoked');
        $this->audit->log('security.session_revoked', $session);

        return response()->json(['message' => 'Device signed out.']);
    }

    public function revokeOtherSessions(Request $request, TokenService $tokens): JsonResponse
    {
        $count = $tokens->revokeAllForUser($request->user(), 'user_revoked_others', $request->attributes->get('auth_session')->id);
        $this->audit->log('security.sessions_revoked', $request->user(), ['count' => $count]);

        return response()->json(['message' => "Signed out of {$count} other device(s).", 'count' => $count]);
    }
}
