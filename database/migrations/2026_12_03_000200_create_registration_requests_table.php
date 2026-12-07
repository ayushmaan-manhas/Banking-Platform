<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('registration_requests', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('reference', 20)->unique();
            $table->string('type', 20);
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->string('email');
            $table->string('phone', 20);
            $table->date('date_of_birth');
            $table->char('nationality', 2);
            $table->string('street', 160);
            $table->string('postal_code', 16);
            $table->string('city', 80);
            $table->char('country', 2);
            $table->string('business_name', 160)->nullable();
            $table->string('registration_number', 40)->nullable();
            $table->string('vat_number', 20)->nullable();
            $table->string('id_document_type', 20);
            $table->text('id_document_number'); // encrypted at rest (Eloquent "encrypted" cast)
            $table->string('id_document_path');
            $table->string('id_document_mime', 60);
            $table->string('password_hash');
            $table->string('status', 20)->default('pending');
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->foreignUlid('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignUlid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();

            // "At most one PENDING application per email". MySQL/MariaDB have no partial
            // indexes, so a generated column holds the email only while pending (NULL
            // otherwise, and NULLs never collide in a UNIQUE index).
            $table->string('pending_email')->nullable()->storedAs("CASE WHEN status = 'pending' THEN email END");
            $table->unique('pending_email');
            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('registration_requests');
    }
};
