<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A message an admin sends to every customer. Delivered by fan-out-on-write: a
        // queued job copies it into each customer's notifications in chunked bulk
        // INSERTs, so reading the bell stays a single indexed query per user.
        Schema::create('announcements', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('title', 120);
            $table->text('body');
            $table->string('level', 10)->default('info');
            $table->foreignUlid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('recipients_count')->default(0);
            $table->timestamp('delivered_at')->nullable();
            $table->timestamps();
        });

        Schema::create('support_tickets', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('reference', 16)->unique();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('subject', 160);
            $table->string('category', 20);
            $table->string('priority', 10)->default('normal');
            // open: waiting for the bank | answered: waiting for the customer | closed
            $table->string('status', 12)->default('open');
            $table->foreignUlid('transaction_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('last_reply_at')->nullable();
            $table->string('last_reply_by', 10)->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'last_reply_at']);
            $table->index(['status', 'last_reply_at']);
        });

        Schema::create('ticket_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignUlid('ticket_id')->constrained('support_tickets')->cascadeOnDelete();
            $table->foreignUlid('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_staff')->default(false);
            $table->text('body');
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name', 160)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['ticket_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_messages');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('announcements');
    }
};
