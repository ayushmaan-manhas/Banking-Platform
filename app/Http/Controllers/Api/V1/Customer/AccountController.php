<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Models\LedgerEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AccountController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return AccountResource::collection($request->user()->accounts()->customer()->orderBy('created_at')->get());
    }

    public function show(Request $request, string $id): AccountResource
    {
        return new AccountResource($request->user()->accounts()->customer()->findOrFail($id));
    }

    /**
     * CSV statement built from the LEDGER (the source of truth), streamed row by row:
     * lazyById() reads 500 entries per query and nothing is held in memory, so a
     * 10-year statement costs the same RAM as a 1-day one.
     */
    public function statement(Request $request, string $id): StreamedResponse
    {
        $account = $request->user()->accounts()->customer()->findOrFail($id);

        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        $from = isset($data['from']) ? now()->parse($data['from'])->startOfDay() : now()->subDays(90)->startOfDay();
        $to = isset($data['to']) ? now()->parse($data['to'])->endOfDay() : now()->endOfDay();

        $filename = sprintf('BankTech-statement-%s-%s-%s.csv', substr($account->iban, -4), $from->format('Ymd'), $to->format('Ymd'));

        return response()->streamDownload(function () use ($account, $from, $to) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel shows umlauts correctly

            fputcsv($out, ['BankTech account statement']);
            fputcsv($out, ['Account', $account->name, 'IBAN', $account->iban, 'BIC', $account->bic]);
            fputcsv($out, ['Period', $from->toDateString(), $to->toDateString()]);
            fputcsv($out, []);
            fputcsv($out, ['Date', 'Reference', 'Type', 'Counterparty', 'Description', 'Amount (EUR)', 'Balance (EUR)']);

            LedgerEntry::query()
                ->where('account_id', $account->id)
                ->whereBetween('created_at', [$from, $to])
                ->with('transaction')
                ->lazyById(500)
                ->each(function (LedgerEntry $entry) use ($out) {
                    $tx = $entry->transaction;
                    fputcsv($out, array_map([$this, 'safeCell'], [
                        $entry->created_at?->format('Y-m-d H:i'),
                        $tx?->reference ?? $entry->memo,
                        $entry->entry_type === 'fee' ? 'Fee' : ($tx?->type->label() ?? $entry->entry_type),
                        $tx?->counterparty_name,
                        $tx?->description,
                        number_format($entry->amount_minor / 100, 2, '.', ''),
                        number_format($entry->balance_after_minor / 100, 2, '.', ''),
                    ]));
                });

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * CSV/formula injection: a payee named "=HYPERLINK(...)" would execute when the
     * statement is opened in Excel. Prefixing with ' makes it plain text.
     */
    public function safeCell(mixed $value): string
    {
        $value = (string) $value;

        return $value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true) && ! is_numeric($value)
            ? "'".$value
            : $value;
    }
}
