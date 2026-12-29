<?php

namespace App\Services;

use App\Mail\HomeCareNotificationMail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class HomeCareMailer
{
    public static function send(
        ?string $email,
        string $name,
        string $subject,
        string $heading,
        array $lines,
        ?string $ctaLabel = null,
        ?string $ctaPath = null
    ): void {
        if (! $email || str_ends_with(strtolower(trim($email)), '.test')) {
            return;
        }

        $frontend = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
        $ctaUrl = $ctaPath ? "{$frontend}{$ctaPath}" : null;

        try {
            Mail::to($email)->send(
                new HomeCareNotificationMail($subject, $heading, $name, $lines, $ctaLabel, $ctaUrl)
            );
        } catch (\Throwable $e) {
            // Never fail a booking/payment/approval API call if SMTP is offline or misconfigured
            Log::warning("HomeCareMailer failed for {$email}: {$e->getMessage()}");
        }
    }
}
