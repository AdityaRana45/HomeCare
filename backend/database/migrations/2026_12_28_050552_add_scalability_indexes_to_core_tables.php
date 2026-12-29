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
        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['worker_id', 'scheduled_date', 'status'], 'bookings_worker_slot_idx');
            $table->index(['customer_id', 'created_at'], 'bookings_customer_created_idx');
            $table->index(['status', 'payment_status'], 'bookings_status_payment_idx');
        });

        Schema::table('withdrawals', function (Blueprint $table) {
            $table->index(['worker_id', 'status'], 'withdrawals_worker_status_idx');
            $table->index(['status', 'created_at'], 'withdrawals_status_created_idx');
        });

        Schema::table('services', function (Blueprint $table) {
            $table->index(['is_active', 'category'], 'services_active_category_idx');
        });

        Schema::table('workers', function (Blueprint $table) {
            $table->index('status', 'workers_status_idx');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index(['role', 'status'], 'users_role_status_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_worker_slot_idx');
            $table->dropIndex('bookings_customer_created_idx');
            $table->dropIndex('bookings_status_payment_idx');
        });

        Schema::table('withdrawals', function (Blueprint $table) {
            $table->dropIndex('withdrawals_worker_status_idx');
            $table->dropIndex('withdrawals_status_created_idx');
        });

        Schema::table('services', function (Blueprint $table) {
            $table->dropIndex('services_active_category_idx');
        });

        Schema::table('workers', function (Blueprint $table) {
            $table->dropIndex('workers_status_idx');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('users_role_status_idx');
        });
    }
};
