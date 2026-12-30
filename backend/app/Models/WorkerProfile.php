<?php

namespace App\Models;

use App\Services\MediaStorage;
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
        return MediaStorage::url($this->profile_photo);
    }

    public function getIdProofUrlAttribute(): ?string
    {
        return MediaStorage::url($this->id_proof_path);
    }

    public function getCertificateUrlAttribute(): ?string
    {
        return MediaStorage::url($this->certificate_path);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
