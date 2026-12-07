<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ULID keys: sortable by creation time (B-tree friendly, unlike random UUIDv4) and
        // not guessable/enumerable in URLs (no /users/1, /users/2 ... IDOR probing).
        Schema::create('users', function (Blueprint $table) {
            $table->ulid('id')->primary();
            // No separate index on role: the composite (role, status, created_at) below
            // serves "WHERE role = ?" through its leftmost prefix.
            $table->string('role', 20)->default('customer');
            $table->string('status', 20)->default('active');
            $table->string('type', 20)->default('individual');
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->string('business_name', 160)->nullable();
            $table->string('email')->unique();
            $table->string('phone', 20)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->char('nationality', 2)->nullable();
            $table->string('street', 160)->nullable();
            $table->string('postal_code', 16)->nullable();
            $table->string('city', 80)->nullable();
            $table->char('country', 2)->nullable();
            $table->string('registration_number', 40)->nullable();
            $table->string('vat_number', 20)->nullable();
            $table->string('password');
            // Transaction PIN: hashed like a password; brute force is capped by a lockout.
            $table->string('pin_hash')->nullable();
            $table->timestamp('pin_set_at')->nullable();
            $table->unsignedTinyInteger('pin_failed_attempts')->default(0);
            $table->timestamp('pin_locked_until')->nullable();
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('last_login_at')->nullable();
            $table->string('last_login_ip', 45)->nullable();
            $table->timestamps();

            $table->index(['role', 'status', 'created_at']);
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('user_id', 26)->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
