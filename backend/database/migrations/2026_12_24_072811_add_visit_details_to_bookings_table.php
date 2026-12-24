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
            $table->string('contact_phone', 20)->nullable()->after('scheduled_time');
            $table->string('landmark')->nullable()->after('address');
            $table->string('city', 100)->nullable()->after('landmark');
            $table->string('state', 100)->nullable()->after('city');
            $table->string('pincode', 20)->nullable()->after('state');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn([
                'contact_phone',
                'landmark',
                'city',
                'state',
                'pincode',
            ]);
        });
    }
};
