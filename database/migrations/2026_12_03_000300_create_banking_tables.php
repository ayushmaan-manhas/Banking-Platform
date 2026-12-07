<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Customer accounts (with an IBAN) and the bank's own system accounts (fee revenue,
        // SEPA / SWIFT clearing, ...). Money is stored in integer cents: floats cannot
        // represent 0.10 exactly, and rounding errors in a ledger are not acceptable.
        Schema::create('accounts', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->nullable()->constrained()->restrictOnDelete();
            $table->string('kind', 10)->default('customer');
            $table->string('system_code', 40)->nullable()->unique();
            $table->string('name', 80);
            $table->string('iban', 34)->nullable()->unique();
            $table->string('bic', 11)->nullable();
            $table->char('currency', 3)->default('EUR');
            $table->string('status', 20)->default('active');
            // Denormalised running balance, kept in step with ledger_entries inside the same
            // DB transaction (the ledger is the source of truth; this makes reads O(1)).
            $table->bigInteger('balance_minor')->default(0);
            // Sum of open holds (pending outgoing payments). available = balance - held.
            $table->bigInteger('held_minor')->default(0);
            $table->foreignUlid('opened_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });

        Schema::create('payees', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20)->default('individual');
            $table->string('name', 140);
            $table->string('nickname', 60)->nullable();
            // SEPA and most of the world use IBANs; SWIFT payees in non-IBAN countries
            // (US, JP, IN ...) are identified by a local account number + BIC instead.
            $table->string('iban', 34)->nullable();
            $table->string('account_number', 34)->nullable();
            $table->string('bic', 11)->nullable();
            $table->char('country', 2);
            $table->string('email')->nullable();
            // Set when the IBAN belongs to a BankTech account: such payees are paid internally.
            $table->foreignUlid('internal_account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->string('status', 20)->default('pending');
            $table->foreignUlid('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('rejection_reason', 255)->nullable();
            $table->timestamps();
            $table->softDeletes();

            // Unique IBAN per customer among NOT-deleted payees (same generated-column trick).
            $table->string('active_iban', 34)->nullable()->storedAs('CASE WHEN deleted_at IS NULL THEN iban END');
            $table->unique(['user_id', 'active_iban']);
            $table->index(['status', 'created_at']);
        });

        Schema::create('transactions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('reference', 24)->unique();
            $table->foreignUlid('account_id')->constrained()->restrictOnDelete();
            $table->foreignUlid('user_id')->nullable()->constrained()->restrictOnDelete();
            $table->string('type', 20);
            $table->string('direction', 6);
            $table->string('status', 20)->default('pending');
            $table->unsignedBigInteger('amount_minor');
            $table->unsignedBigInteger('fee_minor')->default(0);
            $table->char('currency', 3)->default('EUR');
            $table->foreignUlid('payee_id')->nullable()->constrained()->nullOnDelete();
            $table->string('counterparty_name', 140)->nullable();
            $table->string('counterparty_iban', 34)->nullable();
            $table->string('counterparty_account_number', 34)->nullable();
            $table->string('counterparty_bic', 11)->nullable();
            $table->char('counterparty_country', 2)->nullable();
            $table->foreignUlid('counterparty_account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->string('description', 140)->nullable();
            $table->string('purpose', 40)->nullable();
            $table->string('end_to_end_id', 35)->nullable();
            // Idempotency: the client sends a key per payment attempt; a retry with the same
            // key returns the first result instead of paying twice (unique per customer).
            $table->string('idempotency_key', 64)->nullable();
            $table->char('request_hash', 64)->nullable();
            $table->string('document_path')->nullable();
            // Pairs the two legs of an internal transfer (sender "out" <-> recipient "in").
            $table->foreignUlid('linked_transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->string('initiated_via', 10)->default('customer');
            $table->foreignUlid('initiated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUlid('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->string('decision_reason', 255)->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'idempotency_key']);
            // Composite indexes match the real queries: an account's statement (newest
            // first), the admin review queue (status + age), a customer's activity feed.
            $table->index(['account_id', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->index(['user_id', 'created_at']);
            $table->index(['type', 'status']);
        });

        // Double-entry ledger. Every posting ("journal") writes >= 2 rows whose signed
        // amounts sum to zero: money is never created or destroyed, only moved. Rows are
        // append-only: a mistake is corrected by a new reversing journal, never an UPDATE.
        Schema::create('ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->ulid('journal_id')->index();
            $table->foreignUlid('transaction_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignUlid('account_id')->constrained()->restrictOnDelete();
            $table->bigInteger('amount_minor'); // + credit (money in), - debit (money out)
            $table->bigInteger('balance_after_minor');
            $table->string('entry_type', 20);
            $table->string('memo', 140)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['account_id', 'id']);
        });

        Schema::create('cards', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('account_id')->constrained()->restrictOnDelete();
            $table->string('type', 10);
            $table->string('network', 12)->default('visa');
            $table->string('cardholder_name', 26);
            $table->text('pan_encrypted')->nullable();   // AES-256 via the "encrypted" cast
            // Blind index: HMAC-SHA256(PAN, APP_KEY). Ciphertext is randomised (new IV each
            // time) so it cannot be indexed or compared; the HMAC can, without decrypting.
            $table->char('pan_fingerprint', 64)->nullable()->unique();
            $table->char('pan_last4', 4)->nullable();
            $table->text('cvv_encrypted')->nullable();
            $table->unsignedTinyInteger('expiry_month')->nullable();
            $table->unsignedSmallInteger('expiry_year')->nullable();
            $table->string('status', 20)->default('requested');
            $table->string('design', 20)->default('aurora');
            $table->unsignedBigInteger('daily_limit_minor')->default(200000);
            $table->boolean('online_payments')->default(true);
            $table->boolean('contactless')->default(true);
            $table->timestamp('requested_at')->nullable();
            $table->foreignUlid('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('issued_at')->nullable();
            $table->string('decision_reason', 255)->nullable();
            $table->timestamp('frozen_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cards');
        Schema::dropIfExists('ledger_entries');
        Schema::dropIfExists('transactions');
        Schema::dropIfExists('payees');
        Schema::dropIfExists('accounts');
    }
};
