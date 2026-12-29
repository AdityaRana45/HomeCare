<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\HomeCareNotificationMail;
use App\Models\ContactUs;
use App\Models\User;
use App\Services\HomeCareMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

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

        // Notify Admin email(s) via configured SMTP mailer
        $adminRecipients = User::where('role', 'admin')
            ->whereNotNull('email')
            ->get(['name', 'email']);

        if ($adminRecipients->isEmpty() && config('mail.from.address')) {
            $adminRecipients = collect([
                (object) ['name' => 'HomeMaintenance Admin', 'email' => config('mail.from.address')],
            ]);
        }

        foreach ($adminRecipients as $admin) {
            HomeCareMailer::send(
                $admin->email,
                $admin->name ?? 'HomeMaintenance Admin',
                "New Contact Message from {$contact->name} (#{$contact->id})",
                'New Contact Us Inquiry Received',
                [
                    "From: {$contact->name} ({$contact->email})",
                    "Phone: {$contact->phone}",
                    "Message: {$contact->message}",
                ],
                'Reply in Admin Panel',
                '/admin/dashboard'
            );
        }

        return response()->json([
            'message' => 'Thank you! Your message has been sent.',
            'data' => $contact,
        ], 201);
    }

    public function reply(Request $request, ContactUs $contactUs)
    {
        $admin = $request->user();
        if ($admin->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $validated = $request->validate([
            'reply' => 'required|string|min:2|max:2000',
        ]);

        $replyText = trim($validated['reply']);
        $frontend = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');

        try {
            $mailable = new HomeCareNotificationMail(
                "Re: Your HomeMaintenance Support Inquiry (#{$contactUs->id})",
                'Reply from HomeMaintenance Support',
                $contactUs->name,
                [
                    'Need further help? Just reply directly to this email.',
                ],
                'Visit HomeMaintenance',
                $frontend,
                null,
                $replyText,
                $contactUs->message
            );

            $replyToEmail = $admin->email ?: config('mail.from.address');
            if ($replyToEmail) {
                $mailable->replyTo($replyToEmail, $admin->name ?? 'HomeMaintenance Admin');
            }

            Mail::to($contactUs->email)->send($mailable);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Could not send email reply: ' . $e->getMessage(),
            ], 422);
        }

        $contactUs->update([
            'admin_reply' => $replyText,
            'replied_at' => now(),
        ]);

        return response()->json([
            'message' => "Email reply sent to {$contactUs->email}!",
            'data' => $contactUs->fresh(),
        ]);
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
