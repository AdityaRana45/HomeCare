<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('workers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone', 20)->nullable();
            $table->string('city', 100)->nullable();
            $table->string('address', 255)->nullable();
            $table->string('pincode', 15)->nullable();
            $table->enum('status', ['active', 'pending', 'rejected'])->default('pending');
            $table->string('password');
            $table->json('categories')->nullable();
            $table->unsignedInteger('experience_years')->default(0);
            $table->string('service_location')->nullable();
            $table->text('bio')->nullable();
            $table->string('profile_photo')->nullable();
            $table->string('id_type', 50)->nullable();
            $table->string('id_proof_path')->nullable();
            $table->string('certificate_path')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });

        // Move any existing worker accounts from users (+ worker_profiles) into workers
        $existingWorkers = DB::table('users')->where('role', 'worker')->get();
        foreach ($existingWorkers as $oldUser) {
            $profile = DB::table('worker_profiles')->where('user_id', $oldUser->id)->first();

            DB::table('workers')->insert([
                'name' => $oldUser->name,
                'email' => $oldUser->email,
                'phone' => $oldUser->phone,
                'city' => $oldUser->city,
                'address' => $oldUser->address,
                'pincode' => $oldUser->pincode,
                'status' => $oldUser->status,
                'password' => $oldUser->password,
                'categories' => $profile?->categories,
                'experience_years' => $profile?->experience_years ?? 0,
                'service_location' => $profile?->service_location,
                'bio' => $profile?->bio,
                'profile_photo' => $profile?->profile_photo,
                'id_type' => $profile?->id_type,
                'id_proof_path' => $profile?->id_proof_path,
                'certificate_path' => $profile?->certificate_path,
                'created_at' => $oldUser->created_at,
                'updated_at' => $oldUser->updated_at,
            ]);

            DB::table('personal_access_tokens')
                ->where('tokenable_type', 'App\\Models\\User')
                ->where('tokenable_id', $oldUser->id)
                ->delete();

            DB::table('users')->where('id', $oldUser->id)->delete();
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('workers');
    }
};
