<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TransactionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRegistrationRequest;
use App\Models\ContactMessage;
use App\Models\FeeRule;
use App\Models\SupportTicket;
use App\Notifications\AdminAlert;
use App\Services\Auth\JwtService;
use App\Services\RegistrationService;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Endpoints that need no authentication. */
class PublicController extends Controller
{
    public function countries(): JsonResponse
    {
        $countries = collect(config('countries'))
            ->map(fn ($c, $code) => ['code' => $code, 'name' => $c[0], 'sepa' => $c[1], 'iban_length' => $c[2]])
            ->sortBy('name')
            ->values();

        return response()->json(['data' => $countries])->header('Cache-Control', 'public, max-age=86400');
    }

    /** Reference data for forms and the public pricing section. */
    public function config(SettingsService $settings): JsonResponse
    {
        $fees = FeeRule::query()->get()->keyBy('transaction_type');

        return response()->json([
            'bank' => ['name' => config('banktech.bank_name'), 'bic' => config('banktech.bic'), 'currency' => 'EUR'],
            'payment_types' => collect(TransactionType::outgoing())->map(fn (TransactionType $t) => [
                'value' => $t->value,
                'label' => $t->label(),
                'arrival' => $t->arrival(),
                'fee' => $fees->has($t->value) ? [
                    'flat_minor' => $fees[$t->value]->flat_minor,
                    'percent_bp' => $fees[$t->value]->percent_bp,
                    'min_minor' => $fees[$t->value]->min_minor,
                    'max_minor' => $fees[$t->value]->max_minor,
                ] : null,
            ]),
            'swift_purposes' => collect(config('banktech.swift_purposes'))->map(fn ($label, $value) => compact('value', 'label'))->values(),
            'ticket_categories' => collect(SupportTicket::CATEGORIES)->map(fn ($label, $value) => compact('value', 'label'))->values(),
            'limits' => [
                'sepa_instant_max_minor' => $settings->int('sepa_instant_max_minor'),
                'document_required_over_minor' => $settings->int('document_required_over_minor'),
                'daily_outgoing_limit_minor' => $settings->int('daily_outgoing_limit_minor'),
                'max_card_daily_limit_minor' => $settings->int('max_card_daily_limit_minor'),
            ],
        ]);
    }

    public function register(StoreRegistrationRequest $request, RegistrationService $registrations): JsonResponse
    {
        $registration = $registrations->submit($request->validated(), $request->file('id_document'), $request);

        return response()->json([
            'message' => 'Application received. We will email you once it has been reviewed.',
            'reference' => $registration->reference,
        ], 201);
    }

    public function contact(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'subject' => ['required', 'string', 'max:160'],
            'message' => ['required', 'string', 'min:10', 'max:5000'],
            'website' => ['prohibited'], // honeypot
        ]);

        unset($data['website']);
        $message = ContactMessage::create($data + ['ip_address' => $request->ip()]);
        AdminAlert::send('contact', 'New contact message', "{$message->name}: {$message->subject}", '/admin/messages');

        return response()->json(['message' => 'Thank you! We usually reply within one business day.'], 201);
    }

    /** RFC 7517 JWKS: lets any service verify BankTech access tokens. */
    public function jwks(JwtService $jwt): JsonResponse
    {
        return response()->json($jwt->jwks())->header('Cache-Control', 'public, max-age=300');
    }
}
