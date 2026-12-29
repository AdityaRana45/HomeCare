<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Worker extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'city',
        'address',
        'pincode',
        'status',
        'wallet_balance',
        'stripe_account_id',
        'stripe_onboarded',
        'password',
        'categories',
        'experience_years',
        'service_location',
        'bio',
        'profile_photo',
        'id_type',
        'id_proof_path',
        'id_proof_back_path',
        'certificate_path',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'categories' => 'array',
        'wallet_balance' => 'float',
        'stripe_onboarded' => 'boolean',
        'password' => 'hashed',
    ];

    protected $appends = [
        'role',
        'profile_photo_url',
        'id_proof_url',
        'id_proof_back_url',
        'certificate_url',
    ];

    public function getRoleAttribute(): string
    {
        return 'worker';
    }

    public function getProfilePhotoUrlAttribute(): ?string
    {
        return $this->profile_photo ? asset('storage/' . $this->profile_photo) : null;
    }

    public function getIdProofUrlAttribute(): ?string
    {
        return $this->id_proof_path ? asset('storage/' . $this->id_proof_path) : null;
    }

    public function getIdProofBackUrlAttribute(): ?string
    {
        return $this->id_proof_back_path ? asset('storage/' . $this->id_proof_back_path) : null;
    }

    public function getCertificateUrlAttribute(): ?string
    {
        return $this->certificate_path ? asset('storage/' . $this->certificate_path) : null;
    }
}
