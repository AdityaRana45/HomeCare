<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class ServiceController extends Controller
{
    public function index()
    {
        $services = Cache::remember('services:active', 300, function () {
            return Service::where('is_active', true)
                ->orderBy('id', 'asc')
                ->get();
        });

        return response()->json([
            'services' => $services,
        ]);
    }

    public function adminIndex(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        return response()->json([
            'services' => Service::orderBy('id', 'asc')->get(),
        ]);
    }

    public function store(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $validated = $this->validateService($request);
        $service = Service::create($validated);
        Cache::forget('services:active');

        return response()->json([
            'message' => 'Service added successfully!',
            'service' => $service,
        ], 201);
    }

    public function update(Request $request, Service $service)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $validated = $this->validateService($request);
        $service->update($validated);
        $service->refresh();
        Cache::forget('services:active');

        return response()->json([
            'message' => 'Service updated successfully!',
            'service' => $service,
        ]);
    }

    public function destroy(Request $request, Service $service)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $service->delete();
        Cache::forget('services:active');

        return response()->json([
            'message' => 'Service deleted successfully!',
        ]);
    }

    private function validateService(Request $request): array
    {
        $data = $request->validate([
            'title' => 'required|string|min:2|max:255',
            'category' => 'required|string|max:100',
            'location' => 'required|string|max:255',
            'price' => 'required|integer|min:1|max:100000',
            'duration' => 'required|string|max:50',
            'icon' => 'nullable|string|max:20',
            'color_class' => 'nullable|in:clay-blue,clay-amber,clay-purple,clay-mint,clay-red',
            'description' => 'nullable|string|max:1000',
            'is_active' => 'nullable|boolean',
        ]);

        return [
            'title' => $data['title'],
            'category' => $data['category'],
            'location' => $data['location'],
            'price' => $data['price'],
            'duration' => $data['duration'],
            'icon' => ($data['icon'] ?? null) ?: '🔧',
            'color_class' => ($data['color_class'] ?? null) ?: 'clay-blue',
            'description' => $data['description'] ?? '',
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
        ];
    }
}
