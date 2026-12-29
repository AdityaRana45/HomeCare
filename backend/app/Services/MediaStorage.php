<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class MediaStorage
{
    public static function usesCloudinary(): bool
    {
        return filled(config('services.cloudinary.cloud_name'))
            && filled(config('services.cloudinary.api_key'))
            && filled(config('services.cloudinary.api_secret'));
    }

    public static function store(UploadedFile $file, string $folder): string
    {
        if (! self::usesCloudinary()) {
            return $file->store($folder, 'public');
        }

        $cloudName = (string) config('services.cloudinary.cloud_name');
        $apiKey = (string) config('services.cloudinary.api_key');
        $apiSecret = (string) config('services.cloudinary.api_secret');

        $targetFolder = 'homemaintenance/' . trim($folder, '/');
        $timestamp = time();
        $signature = sha1("folder={$targetFolder}&timestamp={$timestamp}{$apiSecret}");

        try {
            $stream = fopen($file->getRealPath(), 'r');
            $response = Http::timeout(25)
                ->attach('file', $stream, $file->getClientOriginalName())
                ->post("https://api.cloudinary.com/v1_1/{$cloudName}/auto/upload", [
                    'api_key' => $apiKey,
                    'timestamp' => $timestamp,
                    'folder' => $targetFolder,
                    'signature' => $signature,
                ]);
            if (is_resource($stream)) {
                fclose($stream);
            }
        } catch (\Throwable) {
            throw ValidationException::withMessages([
                'file' => ['Could not upload file to cloud storage. Please try again.'],
            ]);
        }

        $secureUrl = $response->json('secure_url');
        if (! $response->successful() || ! is_string($secureUrl) || $secureUrl === '') {
            throw ValidationException::withMessages([
                'file' => ['Cloud file upload failed. Please check file format/size and retry.'],
            ]);
        }

        return $secureUrl;
    }

    public static function delete(?string $pathOrUrl): void
    {
        if (! $pathOrUrl) {
            return;
        }

        if (self::isRemoteUrl($pathOrUrl)) {
            self::deleteFromCloudinary($pathOrUrl);
            return;
        }

        Storage::disk('public')->delete($pathOrUrl);
    }

    public static function url(?string $pathOrUrl): ?string
    {
        if (! $pathOrUrl) {
            return null;
        }

        if (self::isRemoteUrl($pathOrUrl)) {
            return $pathOrUrl;
        }

        return asset('storage/' . ltrim($pathOrUrl, '/'));
    }

    private static function isRemoteUrl(string $value): bool
    {
        return str_starts_with($value, 'http://') || str_starts_with($value, 'https://');
    }

    private static function deleteFromCloudinary(string $url): void
    {
        if (! self::usesCloudinary() || ! str_contains($url, 'res.cloudinary.com')) {
            return;
        }

        if (! preg_match('#/(image|raw|video)/upload/(?:v\d+/)?(.+)$#', parse_url($url, PHP_URL_PATH) ?: '', $matches)) {
            return;
        }

        $resourceType = $matches[1];
        $publicId = $matches[2];
        if ($resourceType !== 'raw') {
            $publicId = preg_replace('/\.[^.]+$/', '', $publicId) ?? $publicId;
        }

        $cloudName = (string) config('services.cloudinary.cloud_name');
        $apiKey = (string) config('services.cloudinary.api_key');
        $apiSecret = (string) config('services.cloudinary.api_secret');
        $timestamp = time();
        $signature = sha1("public_id={$publicId}&timestamp={$timestamp}{$apiSecret}");

        try {
            Http::timeout(10)->asForm()->post(
                "https://api.cloudinary.com/v1_1/{$cloudName}/{$resourceType}/destroy",
                [
                    'public_id' => $publicId,
                    'api_key' => $apiKey,
                    'timestamp' => $timestamp,
                    'signature' => $signature,
                ]
            );
        } catch (\Throwable) {
            // Best-effort cleanup so record deletion never fails
        }
    }
}
