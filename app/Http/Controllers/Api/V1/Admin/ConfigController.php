<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\FeeRule;
use App\Services\AuditLogger;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Fee table and business settings. */
class ConfigController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function fees(): JsonResponse
    {
        return response()->json(['data' => FeeRule::query()->orderBy('id')->get()]);
    }

    public function updateFee(Request $request, string $type): JsonResponse
    {
        $data = $request->validate([
            'flat_minor' => ['required', 'integer', 'min:0', 'max:1000000'],
            'percent_bp' => ['required', 'integer', 'min:0', 'max:1000'], // up to 10 %
            'min_minor' => ['nullable', 'integer', 'min:0'],
            'max_minor' => ['nullable', 'integer', 'min:0', 'gte:min_minor'],
        ]);

        $rule = FeeRule::query()->where('transaction_type', $type)->firstOrFail();
        $before = $rule->only(array_keys($data));
        $rule->forceFill($data + ['updated_by' => $request->user()->id])->save();

        $this->audit->log('fees.updated', $rule, ['type' => $type, 'before' => $before, 'after' => $data]);

        return response()->json(['data' => $rule]);
    }

    public function settings(SettingsService $settings): JsonResponse
    {
        return response()->json(['data' => $settings->all()]);
    }

    public function updateSettings(Request $request, SettingsService $settings): JsonResponse
    {
        $data = $request->validate([
            'auto_approve_internal_max_minor' => ['sometimes', 'integer', 'min:0'],
            'auto_approve_instant_max_minor' => ['sometimes', 'integer', 'min:0'],
            'sepa_instant_max_minor' => ['sometimes', 'integer', 'min:100', 'max:10000000'],
            'document_required_over_minor' => ['sometimes', 'integer', 'min:0'],
            'payees_auto_approve' => ['sometimes', 'boolean'],
            'daily_outgoing_limit_minor' => ['sometimes', 'integer', 'min:100'],
            'max_card_daily_limit_minor' => ['sometimes', 'integer', 'min:1000'],
        ]);

        $before = array_intersect_key($settings->all(), $data);
        $settings->set($data, $request->user()->id);
        $this->audit->log('settings.updated', null, ['before' => $before, 'after' => $data]);

        return response()->json(['data' => $settings->all()]);
    }
}
