<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Resources\TicketResource;
use App\Models\SupportTicket;
use App\Services\SupportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rules\File;

class TicketController extends Controller
{
    public function __construct(private readonly SupportService $support) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return TicketResource::collection(
            $request->user()->supportTickets()
                ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
                ->withCount('messages')
                ->latest('last_reply_at')
                ->paginate(15)
        );
    }

    public function store(StoreTicketRequest $request): JsonResponse
    {
        $ticket = $this->support->openTicket($request->user(), $request->safe()->except('attachment'), $request->file('attachment'));

        return (new TicketResource($ticket->load(['messages.author', 'transaction'])))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $id): TicketResource
    {
        return new TicketResource($this->ticket($request, $id)->load(['messages.author', 'transaction']));
    }

    public function reply(Request $request, string $id): TicketResource
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'min:2', 'max:5000'],
            'attachment' => ['nullable', File::types(['jpg', 'jpeg', 'png', 'pdf'])->max(5 * 1024)],
        ]);

        $ticket = $this->ticket($request, $id);
        $this->support->reply($ticket, $request->user(), $data['message'], $request->file('attachment'));

        return new TicketResource($ticket->fresh()->load(['messages.author', 'transaction']));
    }

    public function close(Request $request, string $id): TicketResource
    {
        return new TicketResource($this->support->close($this->ticket($request, $id), $request->user()));
    }

    public function attachment(Request $request, string $id, int $message)
    {
        $ticket = $this->ticket($request, $id);

        return $this->support->attachmentResponse($ticket->messages()->findOrFail($message));
    }

    private function ticket(Request $request, string $id): SupportTicket
    {
        return $request->user()->supportTickets()->findOrFail($id);
    }
}
