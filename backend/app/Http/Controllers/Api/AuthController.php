<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Worker;
use App\Services\HomeCareMailer;
use App\Services\PasswordOtpService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $rules = [
            'name' => 'required|string|min:2|max:255',
            'email' => 'required|email|unique:users,email|unique:workers,email',
            'phone' => ['required', 'string', 'regex:/^[0-9+\-\s]{10,15}$/'],
            'city' => 'required|string|min:2|max:100',
            'address' => 'required|string|min:5|max:255',
            'pincode' => ['required', 'string', 'regex:/^[0-9A-Za-z\s-]{4,10}$/'],
            'role' => 'required|in:customer,worker',
            'password' => [
                'required',
                'string',
                'min:6',
                'confirmed',
                'regex:/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/',
            ],
            'terms_accepted' => 'accepted',
        ];

        $messages = [
            'phone.regex' => 'Please enter a valid phone number (10 to 15 digits).',
            'pincode.regex' => 'Please enter a valid pincode (4 to 10 characters).',
            'password.regex' => 'Password must contain at least 1 capital letter, 1 number, and 1 special character.',
            'terms_accepted.accepted' => 'Please accept the Terms and Privacy Policy.',
        ];

        // Extra required fields & uploads when signing up into the separate workers table
        if ($request->input('role') === 'worker') {
            $rules = array_merge($rules, [
                'categories' => 'required|array|min:1',
                'categories.*' => 'string|max:100',
                'experience_years' => 'required|integer|min:0|max:60',
                'service_location' => 'required|string|min:2|max:255',
                'bio' => 'nullable|string|max:1000',
                'id_type' => 'required|in:Aadhaar Card,PAN Card,Driving License,Passport,Voter ID',
                'profile_photo' => 'required|image|mimes:jpg,jpeg,png|max:4096',
                'id_proof' => 'required|file|mimes:jpg,jpeg,png,pdf|max:4096',
                'id_proof_back' => 'required|file|mimes:jpg,jpeg,png,pdf|max:4096',
                'certificate' => 'required|file|mimes:jpg,jpeg,png,pdf|max:4096',
            ]);
        }

        $validated = $request->validate($rules, $messages);

        if ($validated['role'] === 'worker') {
            $photoPath = $request->file('profile_photo')->store('worker-photos', 'public');
            $idProofPath = $request->file('id_proof')->store('worker-ids', 'public');
            $idProofBackPath = $request->file('id_proof_back')->store('worker-ids', 'public');
            $certPath = $request->file('certificate')->store('worker-certificates', 'public');

            $account = Worker::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'],
                'city' => $validated['city'],
                'address' => $validated['address'],
                'pincode' => $validated['pincode'],
                'status' => 'pending',
                'password' => $validated['password'],
                'categories' => $validated['categories'],
                'experience_years' => $validated['experience_years'],
                'service_location' => $validated['service_location'],
                'bio' => $validated['bio'] ?? null,
                'profile_photo' => $photoPath,
                'id_type' => $validated['id_type'],
                'id_proof_path' => $idProofPath,
                'id_proof_back_path' => $idProofBackPath,
                'certificate_path' => $certPath,
            ]);
        } else {
            $account = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'],
                'city' => $validated['city'],
                'address' => $validated['address'],
                'pincode' => $validated['pincode'],
                'role' => 'customer',
                'status' => 'active',
                'password' => $validated['password'],
            ]);
        }

        $token = $account->createToken('homecare_token')->plainTextToken;

        return response()->json([
            'message' => $validated['role'] === 'worker'
                ? 'Worker account created! Waiting for Admin approval.'
                : 'Account created successfully!',
            'user' => $account,
            'token' => $token,
        ], 201);
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        // Check users table (customers & admins) first, then workers table
        $account = User::where('email', $validated['email'])->first()
            ?? Worker::where('email', $validated['email'])->first();

        if (! $account || ! Hash::check($validated['password'], $account->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if (! ($account instanceof Worker) && $account->status === 'rejected') {
            return response()->json([
                'message' => 'Your account has been rejected by Admin.',
            ], 403);
        }

        $token = $account->createToken('homecare_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful!',
            'user' => $account,
            'token' => $token,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    public function forgotPassword(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        $email = $validated['email'];
        $account = User::where('email', $email)->first()
            ?? Worker::where('email', $email)->first();

        if ($account) {
            $plainToken = Str::random(64);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                [
                    'token' => Hash::make($plainToken),
                    'created_at' => now(),
                ]
            );

            $resetPath = '/reset-password?token=' . urlencode($plainToken) . '&email=' . urlencode($email);

            HomeCareMailer::send(
                $account->email,
                $account->name,
                'Reset Your HomeMaintenance Password',
                'Password Reset Request',
                [
                    'We received a request to reset the password for your HomeMaintenance account.',
                    'Click the button below to choose a new password. This link expires in 60 minutes.',
                    'If you did not request a password reset, you can safely ignore this email.',
                ],
                'Reset Password',
                $resetPath
            );
        }

        return response()->json([
            'message' => 'If an account exists with that email, a password reset link has been sent to your inbox.',
        ]);
    }

    public function resetPassword(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => [
                'required',
                'string',
                'min:6',
                'confirmed',
                'regex:/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/',
            ],
        ], [
            'password.regex' => 'Password must contain at least 1 capital letter, 1 number, and 1 special character.',
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', $validated['email'])
            ->first();

        if (! $record || ! Hash::check($validated['token'], $record->token)) {
            return response()->json([
                'message' => 'This password reset link is invalid.',
            ], 422);
        }

        if ($record->created_at && Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();

            return response()->json([
                'message' => 'This password reset link has expired. Please request a new one.',
            ], 422);
        }

        $account = User::where('email', $validated['email'])->first()
            ?? Worker::where('email', $validated['email'])->first();

        if (! $account) {
            return response()->json([
                'message' => 'Account not found.',
            ], 404);
        }

        $account->update([
            'password' => $validated['password'],
        ]);
        $account->tokens()->delete();

        DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();

        HomeCareMailer::send(
            $account->email,
            $account->name,
            'Your HomeMaintenance Password Was Changed',
            'Password Updated Successfully',
            [
                'Your HomeMaintenance account password was just reset.',
                'You can now login with your new password.',
            ],
            'Login Now',
            '/login'
        );

        return response()->json([
            'message' => 'Password reset successful! You can now login with your new password.',
        ]);
    }

    public function updateCustomerProfile(Request $request)
    {
        $user = $request->user();
        if (! ($user instanceof User) || $user->role !== 'customer') {
            return response()->json(['message' => 'Customers only.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|min:2|max:255',
            'phone' => ['required', 'string', 'regex:/^[0-9+\-\s]{10,15}$/'],
            'city' => 'required|string|min:2|max:100',
            'address' => 'required|string|min:5|max:255',
            'pincode' => ['required', 'string', 'regex:/^[0-9A-Za-z\s-]{4,10}$/'],
        ], [
            'phone.regex' => 'Please enter a valid phone number (10 to 15 digits).',
            'pincode.regex' => 'Please enter a valid pincode (4 to 10 characters).',
        ]);

        $user->update($validated);
        $user->refresh();

        return response()->json([
            'message' => 'Your profile has been updated!',
            'user' => $user,
        ]);
    }

    public function updateCustomerPassword(Request $request)
    {
        $user = $request->user();
        if (! ($user instanceof User) || $user->role !== 'customer') {
            return response()->json(['message' => 'Customers only.'], 403);
        }

        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => [
                'required',
                'string',
                'min:6',
                'confirmed',
                'regex:/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/',
            ],
        ], [
            'password.regex' => 'Password must contain at least 1 capital letter, 1 number, and 1 special character.',
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
            ], 422);
        }

        $user->update(['password' => $validated['password']]);

        HomeCareMailer::send(
            $user->email,
            $user->name,
            'HomeMaintenance Password Changed',
            'Your Password Was Updated',
            [
                'Your HomeMaintenance account password was changed from My Profile.',
                'If you did not make this change, reset your password immediately.',
            ],
            'Open My Profile',
            '/customer/dashboard?tab=profile'
        );

        return response()->json([
            'message' => 'Password updated successfully!',
        ]);
    }

    public function sendCustomerPasswordOtp(Request $request)
    {
        $user = $request->user();
        if (! ($user instanceof User) || $user->role !== 'customer') {
            return response()->json(['message' => 'Customers only.'], 403);
        }

        $res = PasswordOtpService::sendOtp(
            $user,
            "customer_pw_otp:{$user->id}",
            'Customer',
            '/customer/dashboard?tab=profile'
        );

        return response()->json(['message' => $res['message']], $res['status']);
    }

    public function updateCustomerPasswordWithOtp(Request $request)
    {
        $user = $request->user();
        if (! ($user instanceof User) || $user->role !== 'customer') {
            return response()->json(['message' => 'Customers only.'], 403);
        }

        $res = PasswordOtpService::verifyAndUpdate(
            $request,
            $user,
            "customer_pw_otp:{$user->id}",
            'Customer',
            '/customer/dashboard?tab=profile'
        );

        return response()->json(['message' => $res['message']], $res['status']);
    }

    public function sendWorkerPasswordOtp(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        $res = PasswordOtpService::sendOtp(
            $worker,
            "worker_pw_otp:{$worker->id}",
            'Worker',
            '/worker/dashboard'
        );

        return response()->json(['message' => $res['message']], $res['status']);
    }

    public function updateWorkerPasswordWithOtp(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        $res = PasswordOtpService::verifyAndUpdate(
            $request,
            $worker,
            "worker_pw_otp:{$worker->id}",
            'Worker',
            '/worker/dashboard'
        );

        return response()->json(['message' => $res['message']], $res['status']);
    }
}
