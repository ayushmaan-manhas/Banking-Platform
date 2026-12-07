<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row per login on one device. Access JWTs carry its id as "sid", so revoking
        // the row logs that device out within one request, without waiting for JWT expiry.
        Schema::create('auth_sessions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('client', 10)->default('web');
            $table->string('device_name', 120)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->timestamp('last_used_at')->nullable();
            // DATETIME, not TIMESTAMP: TIMESTAMP ends in 2038 and MySQL/MariaDB refuse a
            // NOT NULL TIMESTAMP without a default in strict mode.
            $table->dateTime('expires_at');
            $table->timestamp('revoked_at')->nullable();
            $table->string('revoke_reason', 40)->nullable();
            $table->timestamps();

            $table->index(['user_id', 'revoked_at']);
        });

        // Refresh tokens form a chain per session ("token family"). Each works once: using it
        // stamps used_at and issues the next one. Presenting a used token again means it was
        // copied, so the whole session is revoked (OAuth 2.0 Security BCP refresh rotation).
        // Only the SHA-256 of the token is stored: a database leak does not leak sessions.
        Schema::create('refresh_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignUlid('session_id')->constrained('auth_sessions')->cascadeOnDelete();
            $table->char('token_hash', 64)->unique();
            $table->dateTime('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        // Single-use step-up tokens: the PRIMARY KEY on jti makes "use once" atomic. Two
        // concurrent requests with the same token race on the insert; exactly one wins.
        Schema::create('used_action_tokens', function (Blueprint $table) {
            $table->string('jti', 64)->primary();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('scope', 40);
            $table->dateTime('expires_at')->index();
            $table->timestamp('used_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('used_action_tokens');
        Schema::dropIfExists('refresh_tokens');
        Schema::dropIfExists('auth_sessions');
    }
};
