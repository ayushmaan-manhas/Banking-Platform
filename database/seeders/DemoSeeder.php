<?php

namespace Database\Seeders;

use App\Enums\TransactionType;
use App\Jobs\DeliverAnnouncement;
use App\Models\Account;
use App\Models\Announcement;
use App\Models\ContactMessage;
use App\Models\Payee;
use App\Models\RegistrationRequest;
use App\Models\Transaction;
use App\Models\User;
use App\Services\Auth\PinService;
use App\Services\Banking\CardService;
use App\Services\Banking\PayeeService;
use App\Services\Banking\PaymentService;
use App\Services\RegistrationService;
use App\Services\SupportService;
use App\Support\Reference;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * A believable bank after 30 days of operation, built ONLY through the real services
 * (registration approval, deposits, payments, approvals ...), so every balance is
 * backed by ledger entries and the ledger check on the admin dashboard passes.
 *
 * Demo logins (all customers use transaction PIN 482915):
 *   admin@banktech.test        Admin#2026!
 *   lena@banktech.test         Customer#2026!
 *   jonas@banktech.test        Customer#2026!
 *   mia@nordlicht.test         Customer#2026!
 *   lucas@banktech.test        Customer#2026!
 */
class DemoSeeder extends Seeder
{
    private User $admin;

    private Carbon $today;

    private int $minute = 0;

    public function __construct(
        private readonly RegistrationService $registrations,
        private readonly PaymentService $payments,
        private readonly PayeeService $payees,
        private readonly CardService $cards,
        private readonly PinService $pins,
        private readonly SupportService $support,
    ) {}

    public function run(): void
    {
        // Emails are written to the log immediately instead of waiting for a worker.
        config(['queue.default' => 'sync']);
        $this->today = Carbon::today();
        Storage::disk('local')->deleteDirectory('registrations');
        Storage::disk('local')->deleteDirectory('payments');
        Storage::disk('local')->deleteDirectory('tickets');

        $this->at(-35, function () {
            $this->admin = new User;
            $this->admin->forceFill([
                'role' => User::ROLE_ADMIN,
                'status' => User::STATUS_ACTIVE,
                'type' => 'individual',
                'first_name' => 'Ava',
                'last_name' => 'Novak',
                'email' => 'admin@banktech.test',
                'password' => 'Admin#2026!',
                'country' => 'DE',
                'email_verified_at' => now(),
            ])->save();
        });

        // Service calls attribute their audit entries to this admin.
        Auth::guard('api')->setUser($this->admin);

        // ------------------------------------------------ onboarding (KYC flow)
        $lena = $this->at(-30, fn () => $this->onboard([
            'first_name' => 'Lena', 'last_name' => 'Schmidt', 'email' => 'lena@banktech.test',
            'phone' => '+4915112345678', 'date_of_birth' => '1993-04-17', 'nationality' => 'DE',
            'street' => 'Torstraße 112', 'postal_code' => '10119', 'city' => 'Berlin', 'country' => 'DE',
        ], card: true));

        $jonas = $this->at(-29, fn () => $this->onboard([
            'first_name' => 'Jonas', 'last_name' => 'Weber', 'email' => 'jonas@banktech.test',
            'phone' => '+436641234567', 'date_of_birth' => '1988-11-02', 'nationality' => 'AT',
            'street' => 'Mariahilfer Straße 45', 'postal_code' => '1060', 'city' => 'Wien', 'country' => 'AT',
        ], card: true));

        $mia = $this->at(-27, fn () => $this->onboard([
            'type' => 'business', 'business_name' => 'Nordlicht Studio GmbH', 'registration_number' => 'HRB 182736',
            'vat_number' => 'DE298374615',
            'first_name' => 'Mia', 'last_name' => 'Fischer', 'email' => 'mia@nordlicht.test',
            'phone' => '+4940123456789', 'date_of_birth' => '1985-06-23', 'nationality' => 'DE',
            'street' => 'Große Elbstraße 68', 'postal_code' => '22767', 'city' => 'Hamburg', 'country' => 'DE',
        ]));

        $lucas = $this->at(-20, fn () => $this->onboard([
            'first_name' => 'Lucas', 'last_name' => 'Moreau', 'email' => 'lucas@banktech.test',
            'phone' => '+33612345678', 'date_of_birth' => '1996-02-09', 'nationality' => 'FR',
            'street' => '18 Rue Oberkampf', 'postal_code' => '75011', 'city' => 'Paris', 'country' => 'FR',
        ]));

        foreach ([$lena, $jonas, $mia, $lucas] as $customer) {
            $this->pins->set($customer, '482915');
        }

        $lenaMain = $lena->accounts()->first();
        $lenaSavings = $this->at(-25, fn () => $this->registrations->openAccount($lena, $this->admin, 'Savings'));
        $jonasMain = $jonas->accounts()->first();
        $miaMain = $mia->accounts()->first();
        $lucasMain = $lucas->accounts()->first();

        // ---------------------------------------------------- incoming money
        foreach ([-28, -14, -1] as $day) {
            $this->at($day, fn () => $this->payments->deposit($lenaMain, 325000, ['sender_name' => 'Zalando SE', 'sender_iban' => 'DE89370400440532013000', 'description' => 'Salary '.now()->format('F Y')], $this->admin));
        }
        $this->at(-27, fn () => $this->payments->deposit($jonasMain, 280000, ['sender_name' => 'Erste Bank AG', 'description' => 'Gehalt'], $this->admin));
        $this->at(-26, fn () => $this->payments->deposit($miaMain, 1850000, ['sender_name' => 'Hapag Studio KG', 'sender_iban' => 'DE89370400440532013000', 'description' => 'Invoice NS-2026-031'], $this->admin));
        $this->at(-19, fn () => $this->payments->deposit($lucasMain, 210000, ['sender_name' => 'Société Générale', 'sender_iban' => 'FR7630006000011234567890189', 'description' => 'Virement salaire'], $this->admin));
        $this->at(-9, fn () => $this->payments->deposit($miaMain, 640000, ['sender_name' => 'Elbe Media GmbH', 'description' => 'Invoice NS-2026-044'], $this->admin));

        // ------------------------------------------------------------ payees
        $lenaToJonas = $this->at(-27, fn () => $this->payee($lena, ['type' => 'individual', 'name' => 'Jonas Weber', 'iban' => $jonasMain->iban]));
        $lenaToSophie = $this->at(-24, fn () => $this->payee($lena, ['type' => 'individual', 'name' => 'Sophie Martin', 'iban' => 'FR7630006000011234567890189', 'nickname' => 'Flatmate']));
        $lenaToMehmet = $this->at(-12, fn () => $this->payee($lena, ['type' => 'individual', 'name' => 'Mehmet Yilmaz', 'iban' => 'TR330006100519786457841326', 'bic' => 'TGBATRISXXX', 'nickname' => 'Brother']));
        $lenaToAcme = $this->at(-3, fn () => $this->payee($lena, ['type' => 'business', 'name' => 'Acme Supplies Inc.', 'country' => 'US', 'account_number' => '000123456789', 'bic' => 'CHASUS33']));
        $jonasToLena = $this->at(-11, fn () => $this->payee($jonas, ['type' => 'individual', 'name' => 'Lena Schmidt', 'iban' => $lenaMain->iban]));
        $this->at(0, fn () => $this->payee($jonas, ['type' => 'individual', 'name' => 'Anna Gruber', 'iban' => 'AT611904300234573201'], approve: false));
        $miaToPrint = $this->at(-20, fn () => $this->payee($mia, ['type' => 'business', 'name' => 'Druckerei Berlin GmbH', 'iban' => 'DE89370400440532013000']));
        $miaToLucas = $this->at(-13, fn () => $this->payee($mia, ['type' => 'individual', 'name' => 'Lucas Moreau', 'iban' => $lucasMain->iban, 'nickname' => 'Freelance designer']));
        $lucasToSophie = $this->at(-8, fn () => $this->payee($lucas, ['type' => 'individual', 'name' => 'Sophie Martin', 'iban' => 'FR7630006000011234567890189']));

        // ---------------------------------------------------------- payments
        $this->at(-26, fn () => $this->pay($lena, $lenaMain, TransactionType::InternalTransfer, 4550, 'Dinner split', payee: $lenaToJonas));
        $this->at(-25, fn () => $this->pay($lena, $lenaMain, TransactionType::InternalTransfer, 50000, 'Monthly savings', toAccount: $lenaSavings));
        $this->at(-22, fn () => $this->pay($lena, $lenaMain, TransactionType::Sepa, 12000, 'Apartment deposit share', payee: $lenaToSophie, decision: 'approve'));
        $this->at(-18, fn () => $this->pay($mia, $miaMain, TransactionType::Sepa, 234000, 'Invoice 2026-118', payee: $miaToPrint, decision: 'approve'));
        $this->at(-15, fn () => $this->pay($lena, $lenaMain, TransactionType::SepaInstant, 8000, 'Concert tickets', payee: $lenaToSophie));
        $this->at(-12, fn () => $this->pay($mia, $miaMain, TransactionType::InternalTransfer, 180000, 'Freelance design work', payee: $miaToLucas, decision: 'approve'));
        $this->at(-10, fn () => $this->pay($jonas, $jonasMain, TransactionType::InternalTransfer, 3000, 'Thanks for the tickets', payee: $jonasToLena));
        $this->at(-8, fn () => $this->pay($lena, $lenaMain, TransactionType::Swift, 65000, 'Family support', payee: $lenaToMehmet, purpose: 'family_support', decision: 'approve'));
        $this->at(-6, fn () => $this->pay($lucas, $lucasMain, TransactionType::Sepa, 9500, 'Shared groceries', payee: $lucasToSophie, decision: 'reject'));
        $this->at(-4, fn () => $this->pay($mia, $miaMain, TransactionType::Sepa, 45000, 'Paper stock', payee: $miaToPrint, decision: 'approve'));
        $this->at(-2, fn () => $this->pay($lena, $lenaMain, TransactionType::Sepa, 30000, 'Furniture', payee: $lenaToSophie, decision: 'customer_cancel'));
        $this->at(-1, fn () => $this->pay($lena, $lenaMain, TransactionType::InternalTransfer, 25000, 'Savings top-up', toAccount: $lenaSavings));

        // Waiting in the admin review queue:
        $this->at(0, fn () => $this->pay($lena, $lenaMain, TransactionType::Swift, 125000, 'PO 7781 office chairs', payee: $lenaToAcme, purpose: 'goods'));
        $this->at(0, fn () => $this->pay($lucas, $lucasMain, TransactionType::Sepa, 24000, 'Rent share December', payee: $lucasToSophie));
        $this->at(0, fn () => $this->pay($mia, $miaMain, TransactionType::Sepa, 1250000, 'Invoice 2026-131 annual print contract', payee: $miaToPrint, document: true));
        $this->at(0, fn () => $this->pay($mia, $miaMain, TransactionType::InternalTransfer, 150000, 'Advance for brand project', payee: $miaToLucas));

        // ------------------------------------------------------------- cards
        $this->at(-21, function () use ($lena, $lenaMain) {
            $card = $this->cards->request($lena, $lenaMain, 'physical', 'midnight');
            $this->cards->issue($card, $this->admin);
        });
        $this->at(-16, function () use ($mia, $miaMain) {
            $card = $this->cards->request($mia, $miaMain, 'physical', 'glacier');
            $this->cards->issue($card, $this->admin);
            $this->cards->activate($card->fresh(), $card->fresh()->pan_last4);
        });
        $this->at(0, fn () => $this->cards->request($lucas, $lucasMain, 'virtual', 'sunset'));

        // ----------------------------------------------------------- support
        $this->at(-2, function () use ($lena) {
            $ticket = $this->support->openTicket($lena, [
                'subject' => 'When will my physical card arrive?',
                'category' => 'card',
                'priority' => 'normal',
                'message' => 'Hi! I ordered a physical card about three weeks ago and it shows as shipped, but it has not arrived yet. Can you check the delivery status?',
            ], null);
            $this->at(-1, fn () => $this->support->reply($ticket, $this->admin, 'Hi Lena, your card was posted on '.now()->subDays(20)->format('j M').' with Deutsche Post. Delivery can take up to 15 business days; if it has not arrived by Friday we will block it and send a replacement free of charge.', null));
        });

        $this->at(0, fn () => $this->support->openTicket($jonas, [
            'subject' => 'How long does a payee review take?',
            'category' => 'payment',
            'priority' => 'high',
            'message' => 'I added Anna Gruber as a payee this morning and need to pay her rent share before the 5th. How long does the review usually take?',
        ], null));

        $this->at(-5, function () {
            $announcement = Announcement::create([
                'title' => 'SEPA Instant is live',
                'body' => 'Send euros to any SEPA bank in seconds, 24/7, up to 100,000 EUR per payment. Choose "SEPA Instant" when you send money.',
                'level' => 'success',
                'created_by' => $this->admin->id,
            ]);
            DeliverAnnouncement::dispatchSync($announcement);
        });

        // ------------------------------------------- applications to review
        $this->at(0, fn () => $this->application([
            'first_name' => 'Emma', 'last_name' => 'Rossi', 'email' => 'emma.rossi@example.it',
            'phone' => '+393471234567', 'date_of_birth' => '1999-08-14', 'nationality' => 'IT',
            'street' => 'Via Torino 42', 'postal_code' => '20123', 'city' => 'Milano', 'country' => 'IT',
        ]));
        $this->at(0, fn () => $this->application([
            'type' => 'business', 'business_name' => 'Baltic Wave OÜ', 'registration_number' => '16483920',
            'first_name' => 'Kristjan', 'last_name' => 'Tamm', 'email' => 'kristjan@balticwave.example',
            'phone' => '+3725123456', 'date_of_birth' => '1990-01-30', 'nationality' => 'EE',
            'street' => 'Telliskivi 60a', 'postal_code' => '10412', 'city' => 'Tallinn', 'country' => 'EE',
        ]));

        ContactMessage::create(['name' => 'Paul Becker', 'email' => 'paul.becker@example.de', 'subject' => 'Business account for a GbR?', 'message' => 'Hello, can a GbR (civil-law partnership) open a business account with you, or only GmbH/UG companies?', 'ip_address' => '127.0.0.1']);
        ContactMessage::create(['name' => 'Clara Jensen', 'email' => 'clara@example.dk', 'subject' => 'Press enquiry', 'message' => 'I am writing an article about European neobanks and would love a short interview with your team.', 'ip_address' => '127.0.0.1']);

        Carbon::setTestNow();
        Auth::guard('api')->forgetUser();
    }

    // ------------------------------------------------------------------ helpers

    /** Run $callback with "now" frozen at $days from today (at a plausible time of day). */
    private function at(int $days, callable $callback): mixed
    {
        $this->minute = ($this->minute + 37) % 600;
        $previous = Carbon::hasTestNow() ? Carbon::now() : null;

        // Day 0 stays in the past (earlier today) so nothing is "created in the future".
        $time = $this->today->copy()->addDays($days)->setTime(8, 0)->addMinutes($this->minute);
        Carbon::setTestNow($time->isFuture() ? Carbon::now()->subMinutes(30 - $this->minute % 25) : $time);

        try {
            return $callback();
        } finally {
            Carbon::setTestNow($previous);
        }
    }

    private function application(array $data): RegistrationRequest
    {
        $id = (string) Str::ulid();
        $path = "registrations/{$id}/id-document.pdf";
        Storage::disk('local')->put($path, $this->specimenPdf([
            'SPECIMEN - DEMO IDENTITY DOCUMENT',
            strtoupper($data['last_name']).', '.$data['first_name'],
            'Born '.$data['date_of_birth'].'   Nationality '.$data['nationality'],
            'Document no. '.($data['nationality'] ?? 'XX').'D'.random_int(1000000, 9999999),
            'Not a real document. Generated by BankTech DemoSeeder.',
        ]));

        return RegistrationRequest::create($data + [
            'id' => $id,
            'reference' => Reference::make('REG', 8),
            'type' => $data['type'] ?? 'individual',
            'id_document_type' => 'passport',
            'id_document_number' => ($data['nationality'] ?? 'XX').'D'.random_int(1000000, 9999999),
            'id_document_path' => $path,
            'id_document_mime' => 'application/pdf',
            'password_hash' => Hash::make('Customer#2026!'),
            'status' => RegistrationRequest::STATUS_PENDING,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'DemoSeeder',
        ]);
    }

    private function onboard(array $data, bool $card = false): User
    {
        return $this->registrations->approve($this->application($data), $this->admin, $card);
    }

    private function payee(User $user, array $data, bool $approve = true): Payee
    {
        $payee = $this->payees->create($user, $data, $this->claims($user, 'payee'));

        return $approve && $payee->status === Payee::STATUS_PENDING
            ? $this->payees->approve($payee, $this->admin)
            : $payee;
    }

    private function pay(
        User $user,
        Account $from,
        TransactionType $type,
        int $amountMinor,
        string $description,
        ?Payee $payee = null,
        ?Account $toAccount = null,
        ?string $purpose = null,
        ?string $decision = null,
        bool $document = false,
    ): Transaction {
        $file = $document
            ? UploadedFile::fake()->createWithContent('invoice-2026-131.pdf', $this->specimenPdf(['INVOICE 2026-131', 'Annual print contract', 'Demo document']))
            : null;

        [$tx] = $this->payments->create($user, [
            'account_id' => $from->id,
            'payee_id' => $payee?->id,
            'to_account_id' => $toAccount?->id,
            'type' => $type->value,
            'amount_minor' => $amountMinor,
            'description' => $description,
            'purpose' => $purpose,
        ], $file, (string) Str::uuid(), $this->claims($user, 'payment'));

        if ($decision) {
            Carbon::setTestNow(now()->addMinutes(42));
        }

        return match ($decision) {
            'approve' => $this->payments->approve($tx, $this->admin, 'Checked: payee and amount plausible'),
            'reject' => $this->payments->reject($tx, $this->admin, 'Beneficiary name does not match the account holder'),
            'customer_cancel' => $this->payments->cancel($tx, $user, 'Cancelled by customer'),
            default => $tx,
        };
    }

    /** What RequireStepUp would put on the request after a correct PIN. */
    private function claims(User $user, string $scope): object
    {
        return (object) [
            'jti' => (string) Str::ulid(),
            'sub' => $user->id,
            'scope' => $scope,
            'exp' => now()->addMinutes(5)->timestamp,
        ];
    }

    /** A tiny valid single-page PDF, so the admin document viewer has something to show. */
    private function specimenPdf(array $lines): string
    {
        $text = 'BT /F1 13 Tf 36 220 Td 18 TL';
        foreach ($lines as $line) {
            $text .= ' ('.str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], Str::ascii($line)).') Tj T*';
        }
        $text .= ' ET';

        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 480 280] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length '.strlen($text)." >>\nstream\n{$text}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $i => $body) {
            $offsets[] = strlen($pdf);
            $pdf .= ($i + 1)." 0 obj\n{$body}\nendobj\n";
        }

        $xref = strlen($pdf);
        $pdf .= "xref\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n";
        foreach ($offsets as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }

        return $pdf."trailer\n<< /Size ".(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF\n";
    }
}
