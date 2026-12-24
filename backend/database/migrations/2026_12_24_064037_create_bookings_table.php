<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('worker_id')->constrained('workers')->cascadeOnDelete();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->date('scheduled_date');
            $table->string('scheduled_time', 30);
            $table->string('address');
            $table->text('notes')->nullable();
            $table->decimal('total_amount', 10, 2);
            $table->decimal('platform_fee', 10, 2);
            $table->decimal('worker_earning', 10, 2);
            $table->string('status', 40)->default('pending_worker');
            $table->string('payment_status', 30)->default('unpaid');
            $table->string('payout_status', 30)->default('pending');
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('worker_completed_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedTinyInteger('rating')->nullable();
            $table->text('review')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
