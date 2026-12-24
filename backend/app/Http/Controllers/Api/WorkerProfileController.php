<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Worker;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class WorkerProfileController extends Controller
{
    public function show(Request $request)
    {
        $worker = $request->user();

        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Only workers can access this.'], 403);
        }

        return response()->json([
            'user' => $worker,
            'profile' => $worker,
        ]);
    }

    public function store(Request $request)
    {
        $worker = $request->user();

        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Only workers can update a worker profile.'], 403);
        }

        $validated = $request->validate([
            'phone' => ['required', 'string', 'regex:/^[0-9+\-\s]{10,15}$/'],
            'city' => 'required|string|min:2|max:100',
            'address' => 'required|string|min:5|max:255',
            'pincode' => ['required', 'string', 'regex:/^[0-9A-Za-z\s-]{4,10}$/'],
            'bio' => 'nullable|string|max:1000',
            'profile_photo' => 'nullable|image|mimes:jpg,jpeg,png|max:4096',
        ], [
            'phone.regex' => 'Please enter a valid phone number (10 to 15 digits).',
            'pincode.regex' => 'Please enter a valid pincode (4 to 10 characters).',
        ]);

        $worker->update([
            'phone' => $validated['phone'],
            'city' => $validated['city'],
            'address' => $validated['address'],
            'pincode' => $validated['pincode'],
            'bio' => $validated['bio'] ?? null,
            'profile_photo' => $this->replaceFile($request, 'profile_photo', 'worker-photos', $worker->profile_photo),
        ]);

        $worker->refresh();

        return response()->json([
            'message' => 'Profile updated successfully!',
            'user' => $worker,
            'profile' => $worker,
        ]);
    }

    private function replaceFile(Request $request, string $field, string $folder, ?string $currentPath): ?string
    {
        if (! $request->hasFile($field)) {
            return $currentPath;
        }

        if ($currentPath) {
            Storage::disk('public')->delete($currentPath);
        }

        return $request->file($field)->store($folder, 'public');
    }
}
