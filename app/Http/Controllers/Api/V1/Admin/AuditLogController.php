<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $page = AuditLog::query()
            ->with('actor:id,first_name,last_name,role')
            ->when($request->query('action'), fn ($q, $v) => $q->where('action', 'like', "{$v}%")) // prefix LIKE can use the index
            ->when($request->query('actor_id'), fn ($q, $v) => $q->where('actor_id', $v))
            ->when($request->query('subject_id'), fn ($q, $v) => $q->where('subject_id', $v))
            ->latest('id')
            ->paginate(30);

        return response()->json([
            'data' => collect($page->items())->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'actor' => $log->actor ? ['id' => $log->actor->id, 'name' => $log->actor->name, 'role' => $log->actor->role] : null,
                'subject_type' => $log->subject_type,
                'subject_id' => $log->subject_id,
                'ip_address' => $log->ip_address,
                'meta' => $log->meta,
                'created_at' => $log->created_at?->toIso8601String(),
            ]),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }
}
