<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WorkerProfile extends Model
{
    protected $fillable = [
        'user_id',
        'categories',
        'experience_years',
        'service_location',
        'bio',
        'profile_photo',
        'id_type',
        'id_proof_path',
        'certificate_path',
        'document_path',
    ];

    protected $casts = [
        'categories' => 'array',
    ];

    protected $appends = [
        'profile_photo_url',
        'id_proof_url',
        'certificate_url',
    ];

    public function getProfilePhotoUrlAttribute(): ?string
    {
        return $this->profile_photo ? asset('storage/' . $this->profile_photo) : null;
    }

    public function getIdProofUrlAttribute(): ?string
    {
        return $this->id_proof_path ? asset('storage/' . $this->id_proof_path) : null;
    }

    public function getCertificateUrlAttribute(): ?string
    {
        return $this->certificate_path ? asset('storage/' . $this->certificate_path) : null;
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
