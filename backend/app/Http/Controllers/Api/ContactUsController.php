<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContactUs;
use Illuminate\Http\Request;

class ContactUsController extends Controller
{
    public function index(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $messages = ContactUs::orderBy('id', 'desc')->get();

        return response()->json([
            'messages' => $messages,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:20',
            'message' => 'required|string|max:255',
        ]);

        $contact = ContactUs::create($validated);
        $contact->refresh();

        return response()->json([
            'message' => 'Thank you! Your message has been sent.',
            'data' => $contact,
        ], 201);
    }

    public function destroy(Request $request, ContactUs $contactUs)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $contactUs->delete();

        return response()->json([
            'message' => 'Message deleted successfully!',
        ]);
    }
}
