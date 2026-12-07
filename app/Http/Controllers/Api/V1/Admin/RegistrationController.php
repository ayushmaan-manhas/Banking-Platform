<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\RegistrationResource;
use App\Http\Resources\UserResource;
use App\Models\RegistrationRequest;
use App\Services\AuditLogger;
use App\Services\RegistrationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class RegistrationController extends Controller
{
    public function __construct(private readonly RegistrationService $registrations) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $status = $request->query('status', RegistrationRequest::STATUS_PENDING);

        return RegistrationResource::collection(
            RegistrationRequest::query()
                ->when($status !== 'all', fn ($q) => $q->where('status', $status))
                ->when($request->query('q'), fn ($q, $v) => $q->where(fn ($w) => $w
                    ->where('email', 'like', "%{$v}%")
                    ->orWhere('last_name', 'like', "%{$v}%")
                    ->orWhere('reference', 'like', "%{$v}%")
                    ->orWhere('business_name', 'like', "%{$v}%")))
                ->with('reviewer:id,first_name,last_name')
                ->oldest()
                ->paginate(15)
        );
    }

    public function show(string $id): RegistrationResource
    {
        return new RegistrationResource(RegistrationRequest::query()->with('reviewer')->findOrFail($id));
    }

    public function approve(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['issue_virtual_card' => ['boolean']]);
        $user = $this->registrations->approve(
            RegistrationRequest::query()->findOrFail($id),
            $request->user(),
            (bool) ($data['issue_virtual_card'] ?? false),
        );

        return response()->json([
            'message' => "Account opened for {$user->name}. A welcome email is on its way.",
            'data' => new UserResource($user->load('accounts')),
        ]);
    }

    /** Decline = delete the application and its ID document (GDPR). */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);
        $this->registrations->decline(RegistrationRequest::query()->findOrFail($id), $request->user(), $data['reason'] ?? null);

        return response()->json(['message' => 'Application declined and its data deleted.']);
    }

    /** ID document, streamed from the private disk to an authenticated admin only. */
    public function document(string $id, AuditLogger $audit): StreamedResponse
    {
        $registration = RegistrationRequest::query()->findOrFail($id);
        abort_unless(Storage::disk('local')->exists($registration->id_document_path), 404);

        $audit->log('registration.document_viewed', $registration, ['reference' => $registration->reference]);

        return Storage::disk('local')->response($registration->id_document_path, null, [
            'Content-Type' => $registration->id_document_mime,
            'Content-Disposition' => 'inline',
        ]);
    }
}
