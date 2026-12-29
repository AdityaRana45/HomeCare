<?php

namespace App\Services;

use App\Mail\HomeCareNotificationMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

class PasswordOtpService
{
    public static function sendOtp(object $account, string $cacheKey, string $label, string $ctaPath): array
    {
        $otp = (string) random_int(100000, 999999);

        Cache::put($cacheKey, [
            'hash' => Hash::make($otp),
            'attempts' => 0,
        ], now()->addMinutes(10));

        $frontend = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');

        try {
            Mail::to($account->email)->send(
                new HomeCareNotificationMail(
                    "HomeMaintenance {$label} Password Change OTP",
                    'Password Verification Code',
                    $account->name ?? 'User',
                    [
                        'Use the 6-digit verification OTP below to confirm your password change:',
                        'This OTP expires in 10 minutes. Do not share it with anyone.',
                        'If you did not request a password change, ignore this email.',
                    ],
                    'Open My Profile',
                    "{$frontend}{$ctaPath}",
                    $otp
                )
            );
        } catch (\Throwable $e) {
            Cache::forget($cacheKey);

            return [
                'ok' => false,
                'status' => 422,
                'message' => 'Could not send verification email: ' . $e->getMessage(),
            ];
        }

        $mailer = config('mail.default');

        return [
            'ok' => true,
            'status' => 200,
            'message' => $mailer === 'log'
                ? "6-digit OTP generated for {$account->email} (written to backend/storage/logs/laravel.log because MAIL_MAILER=log). Valid for 10 minutes."
                : "6-digit OTP sent to {$account->email}! Valid for 10 minutes.",
        ];
    }

    public static function verifyAndUpdate(
        Request $request,
        object $account,
        string $cacheKey,
        string $label,
        string $ctaPath
    ): array {
        $validated = $request->validate([
            'otp' => 'required|digits:6',
            'password' => [
                'required',
                'string',
                'min:6',
                'confirmed',
                'regex:/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/',
            ],
        ], [
            'otp.digits' => 'OTP must be a 6-digit number.',
            'password.regex' => 'Password must contain at least 1 capital letter, 1 number, and 1 special character.',
        ]);

        $cached = Cache::get($cacheKey);
        if (! $cached || empty($cached['hash'])) {
            return [
                'ok' => false,
                'status' => 422,
                'message' => 'OTP expired or not requested yet. Click "Send 6-Digit OTP" first.',
            ];
        }

        if (($cached['attempts'] ?? 0) >= 5) {
            Cache::forget($cacheKey);

            return [
                'ok' => false,
                'status' => 422,
                'message' => 'Too many incorrect OTP attempts. Please request a new OTP.',
            ];
        }

        if (! Hash::check($validated['otp'], $cached['hash'])) {
            Cache::put($cacheKey, [
                'hash' => $cached['hash'],
                'attempts' => ($cached['attempts'] ?? 0) + 1,
            ], now()->addMinutes(10));

            return [
                'ok' => false,
                'status' => 422,
                'message' => 'Invalid 6-digit OTP. Please check your email and try again.',
            ];
        }

        $account->update(['password' => $validated['password']]);
        Cache::forget($cacheKey);

        return [
            'ok' => true,
            'status' => 200,
            'message' => 'Password updated successfully!',
        ];
    }
}
