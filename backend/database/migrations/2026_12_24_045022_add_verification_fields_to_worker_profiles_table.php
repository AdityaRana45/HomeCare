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
        Schema::table('worker_profiles', function (Blueprint $table) {
            $table->string('profile_photo')->nullable()->after('bio');
            $table->string('id_type', 50)->nullable()->after('profile_photo');
            $table->string('id_proof_path')->nullable()->after('id_type');
            $table->string('certificate_path')->nullable()->after('id_proof_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('worker_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'profile_photo',
                'id_type',
                'id_proof_path',
                'certificate_path',
            ]);
        });
    }
};
