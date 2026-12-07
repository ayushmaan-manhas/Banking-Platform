<?php

namespace Tests\Unit;

use App\Enums\TransactionStatus;
use App\Enums\TransactionType;
use App\Models\FeeRule;
use App\Rules\StrongPin;
use App\Services\Banking\CardService;
use App\Services\Banking\FeeService;
use App\Services\Banking\IbanService;
use Illuminate\Support\Facades\Validator;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class BankingRulesTest extends TestCase
{
    #[DataProvider('validIbans')]
    public function test_it_accepts_valid_ibans(string $iban): void
    {
        $this->assertTrue(app(IbanService::class)->isValid($iban));
    }

    public static function validIbans(): array
    {
        return [
            'DE' => ['DE89 3704 0044 0532 0130 00'],
            'FR' => ['FR7630006000011234567890189'],
            'AT' => ['AT611904300234573201'],
            'NL' => ['nl91abna0417164300'],
            'TR (non-SEPA)' => ['TR330006100519786457841326'],
        ];
    }

    public function test_it_rejects_bad_checksums_lengths_and_unknown_countries(): void
    {
        $iban = app(IbanService::class);

        $this->assertFalse($iban->isValid('DE89370400440532013001')); // one digit changed
        $this->assertFalse($iban->isValid('DE8937040044053201300'));  // too short
        $this->assertFalse($iban->isValid('XX89370400440532013000')); // unknown country
        $this->assertFalse($iban->isValid('not an iban'));
    }

    public function test_generated_ibans_are_valid_german_ibans(): void
    {
        $service = app(IbanService::class);

        for ($i = 0; $i < 50; $i++) {
            $iban = $service->generate();
            $this->assertStringStartsWith('DE', $iban);
            $this->assertSame(22, strlen($iban));
            $this->assertTrue($service->isValid($iban), $iban);
        }
    }

    public function test_card_numbers_pass_the_luhn_check(): void
    {
        $this->assertTrue(CardService::luhnValid('4242424242424242'));
        $this->assertFalse(CardService::luhnValid('4242424242424241'));

        $pan = app(CardService::class)->generatePan();
        $this->assertSame(16, strlen($pan));
        $this->assertStringStartsWith(config('banktech.card_bin'), $pan);
        $this->assertTrue(CardService::luhnValid($pan));
    }

    public function test_fees_use_integer_maths_with_half_up_rounding_and_clamping(): void
    {
        $fees = app(FeeService::class);

        $this->assertSame(0, $fees->calculate(TransactionType::InternalTransfer, 123456));
        $this->assertSame(100, $fees->calculate(TransactionType::Sepa, 5000));

        // SWIFT: 15.00 + 0.10 %, min 15.00, max 150.00
        $this->assertSame(1500 + 100, $fees->calculate(TransactionType::Swift, 100000));     // 1,000 EUR
        $this->assertSame(15000, $fees->calculate(TransactionType::Swift, 500000000));       // capped

        FeeRule::query()->where('transaction_type', 'sepa')->update(['flat_minor' => 0, 'percent_bp' => 25]);
        $this->assertSame(1, $fees->calculate(TransactionType::Sepa, 200));  // 0.5 cent rounds up
        $this->assertSame(0, $fees->calculate(TransactionType::Sepa, 199));  // 0.4975 cent rounds down
    }

    public function test_transaction_state_machine_only_allows_legal_moves(): void
    {
        $this->assertTrue(TransactionStatus::Pending->canTransitionTo(TransactionStatus::Completed));
        $this->assertTrue(TransactionStatus::Completed->canTransitionTo(TransactionStatus::Reversed));
        $this->assertFalse(TransactionStatus::Completed->canTransitionTo(TransactionStatus::Pending));
        $this->assertFalse(TransactionStatus::Rejected->canTransitionTo(TransactionStatus::Completed));
        $this->assertFalse(TransactionStatus::Reversed->canTransitionTo(TransactionStatus::Completed));
    }

    public function test_weak_pins_are_rejected(): void
    {
        foreach (['123456', '111111', '987654', '1234', '12a456'] as $pin) {
            $this->assertTrue(Validator::make(['pin' => $pin], ['pin' => [new StrongPin]])->fails(), $pin);
        }

        $dob = new \DateTimeImmutable('1993-04-17');
        $this->assertTrue(Validator::make(['pin' => '170493'], ['pin' => [new StrongPin($dob)]])->fails());
        $this->assertFalse(Validator::make(['pin' => '482915'], ['pin' => [new StrongPin($dob)]])->fails());
    }
}
