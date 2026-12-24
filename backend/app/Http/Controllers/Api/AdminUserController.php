<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Worker;
use App\Services\HomeCareMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    public function index(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        // Customers & Admins from `users` table + Workers from `workers` table
        $users = User::orderBy('id', 'asc')->get();
        $workers = Worker::orderBy('id', 'asc')->get();

        $combined = $users->concat($workers)->values();

        return response()->json([
            'users' => $combined,
        ]);
    }

    public function update(Request $request, User $user)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
                Rule::unique('workers', 'email'),
            ],
            'phone' => 'nullable|string|max:20',
            'role' => 'required|in:customer,admin',
            'status' => 'required|in:active,pending,rejected',
        ]);

        if ($user->id === $request->user()->id && ($validated['role'] !== 'admin' || $validated['status'] !== 'active')) {
            return response()->json([
                'message' => 'You cannot remove your own admin role or deactivate your own account.',
            ], 422);
        }

        $user->update($validated);
        $user->refresh();

        return response()->json([
            'message' => 'User updated successfully!',
            'user' => $user,
        ]);
    }

    public function updateWorker(Request $request, Worker $worker)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('workers', 'email')->ignore($worker->id),
                Rule::unique('users', 'email'),
            ],
            'phone' => 'nullable|string|max:20',
            'status' => 'required|in:active,pending,rejected',
        ]);

        $previousStatus = $worker->status;
        $worker->update($validated);
        $worker->refresh();

        if ($previousStatus !== $worker->status && in_array($worker->status, ['active', 'rejected'], true)) {
            HomeCareMailer::send(
                $worker->email,
                $worker->name,
                $worker->status === 'active'
                    ? 'HomeCare Profile Verified & Approved!'
                    : 'HomeCare Worker Profile Status Update',
                $worker->status === 'active'
                    ? 'Your Profile Is Verified!'
                    : 'Profile Not Approved',
                $worker->status === 'active'
                    ? [
                        'Congratulations! Admin has verified your documents and activated your worker account.',
                        'You can now receive and accept paid customer bookings.',
                    ]
                    : [
                        'Your worker profile was not approved by Admin.',
                        'Please contact HomeCare Support if you need help.',
                    ],
                'Open Worker Dashboard',
                '/worker/dashboard'
            );
        }

        return response()->json([
            'message' => 'Worker updated successfully!',
            'user' => $worker,
        ]);
    }

    public function destroy(Request $request, User $user)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        if ($user->id === $request->user()->id) {
            return response()->json([
                'message' => 'You cannot delete your own admin account.',
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'message' => 'User deleted successfully!',
        ]);
    }

    public function destroyWorker(Request $request, Worker $worker)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $files = array_filter([
            $worker->profile_photo,
            $worker->id_proof_path,
            $worker->id_proof_back_path,
            $worker->certificate_path,
        ]);
        if (! empty($files)) {
            Storage::disk('public')->delete($files);
        }

        $worker->tokens()->delete();
        $worker->delete();

        return response()->json([
            'message' => 'Worker deleted successfully!',
        ]);
    }
}
