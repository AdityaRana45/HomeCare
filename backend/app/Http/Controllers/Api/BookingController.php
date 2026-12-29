<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Service;
use App\Models\User;
use App\Models\Worker;
use App\Services\HomeCareMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Stripe\StripeClient;

class BookingController extends Controller
{
    public function workersForService(Service $service)
    {
        if (! $service->is_active) {
            return response()->json(['workers' => []]);
        }

        $workers = Worker::where('status', 'active')
            ->whereJsonContains('categories', $service->category)
            ->orderBy('id', 'asc')
            ->get();

        $workerIds = $workers->pluck('id');
        $ratedBookings = Booking::with('customer:id,name')
            ->whereIn('worker_id', $workerIds)
            ->where('status', 'completed')
            ->whereNotNull('rating')
            ->latest('completed_at')
            ->get()
            ->groupBy('worker_id');

        $mapped = $workers->map(function (Worker $w) use ($ratedBookings) {
            $reviews = $ratedBookings->get($w->id, collect());
            $count = $reviews->count();
            $avg = $count > 0 ? round((float) $reviews->avg('rating'), 1) : null;

            return [
                'id' => $w->id,
                'name' => $w->name,
                'city' => $w->city,
                'experience_years' => $w->experience_years,
                'service_location' => $w->service_location,
                'bio' => $w->bio,
                'categories' => $w->categories,
                'profile_photo_url' => $w->profile_photo_url,
                'avg_rating' => $avg,
                'reviews_count' => $count,
                'recent_reviews' => $reviews->take(3)->map(fn (Booking $b) => [
                    'id' => $b->id,
                    'rating' => $b->rating,
                    'review' => $b->review,
                    'customer_name' => $b->customer?->name ?? 'Customer',
                ])->values(),
            ];
        });

        return response()->json([
            'workers' => $mapped,
        ]);
    }

    public function customerIndex(Request $request)
    {
        $user = $request->user();
        if (! $this->canBook($user)) {
            return response()->json(['message' => 'Customers or Admins only.'], 403);
        }

        $bookings = Booking::with([
            'service:id,title,category,price,duration,icon,color_class',
            'worker:id,name,phone,city,profile_photo',
        ])
            ->where('customer_id', $user->id)
            ->latest('id')
            ->get();

        return response()->json(['bookings' => $bookings]);
    }

    public function customerShow(Request $request, Booking $booking)
    {
        $user = $request->user();
        if (! $this->canBook($user) || $booking->customer_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized booking access.'], 403);
        }

        $booking->load([
            'service:id,title,category,price,duration,icon,color_class',
            'worker:id,name,phone,city,profile_photo',
            'customer:id,name,email,phone',
        ]);

        return response()->json(['booking' => $booking]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        if (! $this->canBook($user)) {
            return response()->json(['message' => 'Workers cannot book a service. Please use a Customer or Admin account.'], 403);
        }

        $validated = $this->validateBookingInput($request);
        [$service, $worker] = $this->resolveServiceAndWorker($validated);

        $booking = $this->createBookingRecord($user, $service, $worker, $validated);

        return response()->json([
            'message' => "Paid ₹{$booking->total_amount} into HomeMaintenance Escrow! Waiting for {$worker->name} to accept.",
            'booking' => $booking,
        ], 201);
    }

    public function stripeCheckout(Request $request)
    {
        $user = $request->user();
        if (! $this->canBook($user)) {
            return response()->json(['message' => 'Workers cannot book a service. Please use a Customer or Admin account.'], 403);
        }

        $secret = config('services.stripe.secret');
        if (! $secret) {
            return response()->json([
                'message' => 'Stripe secret key is missing. Add STRIPE_SECRET=sk_test_... in backend/.env and restart php artisan serve.',
            ], 422);
        }

        $validated = $this->validateBookingInput($request);
        [$service, $worker] = $this->resolveServiceAndWorker($validated);

        $frontendUrl = rtrim($request->headers->get('Origin') ?: env('FRONTEND_URL', 'http://localhost:5173'), '/');

        try {
            $stripe = new StripeClient($secret);
            $session = $stripe->checkout->sessions->create([
                'mode' => 'payment',
                'customer_email' => $user->email,
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'inr',
                        'unit_amount' => (int) round($service->price * 100),
                        'product_data' => [
                            'name' => $service->title,
                            'description' => "HomeMaintenance ({$service->category}) with {$worker->name} on {$validated['scheduled_date']} ({$validated['scheduled_time']})",
                        ],
                    ],
                    'quantity' => 1,
                ]],
                'metadata' => [
                    'customer_id' => (string) $user->id,
                    'worker_id' => (string) $worker->id,
                    'service_id' => (string) $service->id,
                    'scheduled_date' => $validated['scheduled_date'],
                    'scheduled_time' => $validated['scheduled_time'],
                    'contact_phone' => $validated['contact_phone'],
                    'address' => mb_substr($validated['address'], 0, 255),
                    'landmark' => mb_substr($validated['landmark'] ?? '', 0, 255),
                    'city' => mb_substr($validated['city'], 0, 100),
                    'state' => mb_substr($validated['state'], 0, 100),
                    'pincode' => $validated['pincode'],
                    'latitude' => isset($validated['latitude']) ? (string) $validated['latitude'] : '',
                    'longitude' => isset($validated['longitude']) ? (string) $validated['longitude'] : '',
                    'notes' => mb_substr($validated['notes'] ?? '', 0, 450),
                ],
                'success_url' => "{$frontendUrl}/booking/confirmed?session_id={CHECKOUT_SESSION_ID}",
                'cancel_url' => "{$frontendUrl}/services?payment=cancelled",
            ]);

            return response()->json([
                'checkout_url' => $session->url,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Stripe Checkout error: ' . $e->getMessage(),
            ], 422);
        }
    }

    public function confirmStripeCheckout(Request $request)
    {
        $user = $request->user();
        if (! $this->canBook($user)) {
            return response()->json(['message' => 'Customers or Admins only.'], 403);
        }

        $validated = $request->validate([
            'session_id' => 'required|string|max:255',
        ]);

        // Return existing booking cleanly if user refreshes the success URL
        $existing = Booking::with([
            'service:id,title,category,price,duration,icon,color_class',
            'worker:id,name,phone,city,profile_photo',
            'customer:id,name,email,phone',
        ])->where('stripe_session_id', $validated['session_id'])->first();

        if ($existing) {
            return response()->json([
                'message' => "Stripe payment verified! Waiting for {$existing->worker?->name} to accept.",
                'booking' => $existing,
            ]);
        }

        $secret = config('services.stripe.secret');
        if (! $secret) {
            return response()->json(['message' => 'Stripe secret key is not configured.'], 422);
        }

        try {
            $stripe = new StripeClient($secret);
            $session = $stripe->checkout->sessions->retrieve($validated['session_id']);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Could not verify Stripe payment: ' . $e->getMessage()], 422);
        }

        if ($session->payment_status !== 'paid') {
            return response()->json(['message' => 'Stripe payment is not completed yet.'], 422);
        }

        $meta = $session->metadata?->toArray() ?? [];
        if ((int) ($meta['customer_id'] ?? 0) !== $user->id) {
            return response()->json(['message' => 'Unauthorized payment session.'], 403);
        }

        $service = Service::findOrFail((int) $meta['service_id']);
        $worker = Worker::findOrFail((int) $meta['worker_id']);
        $bookingData = [
            'scheduled_date' => $meta['scheduled_date'],
            'scheduled_time' => $meta['scheduled_time'],
            'contact_phone' => $meta['contact_phone'] ?? $user->phone,
            'address' => $meta['address'],
            'landmark' => $meta['landmark'] ?? null,
            'city' => $meta['city'] ?? $user->city,
            'state' => $meta['state'] ?? null,
            'pincode' => $meta['pincode'] ?? $user->pincode,
            'latitude' => ($meta['latitude'] ?? '') !== '' ? (float) $meta['latitude'] : null,
            'longitude' => ($meta['longitude'] ?? '') !== '' ? (float) $meta['longitude'] : null,
            'notes' => $meta['notes'] ?? null,
        ];

        $paymentIntentId = is_string($session->payment_intent)
            ? $session->payment_intent
            : ($session->payment_intent->id ?? null);

        $booking = $this->createBookingRecord(
            $user,
            $service,
            $worker,
            $bookingData,
            $session->id,
            $paymentIntentId
        );

        return response()->json([
            'message' => "Stripe payment of ₹{$booking->total_amount} received into HomeMaintenance Escrow! Waiting for {$worker->name} to accept.",
            'booking' => $booking,
        ], 201);
    }

    public function customerCancel(Request $request, Booking $booking)
    {
        $user = $request->user();
        if (! ($user instanceof User) || $booking->customer_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized booking access.'], 403);
        }

        if ($booking->status !== 'pending_worker') {
            return response()->json([
                'message' => 'You can only cancel before the worker accepts. Please contact Admin for active job refunds.',
            ], 422);
        }

        // 10% platform cancellation fee, 90% refunded to customer
        $cancellationFee = round((float) $booking->total_amount * 0.10, 2);
        $refunded = $this->refundBooking($booking, 'cancelled', $cancellationFee);
        $refunded->load([
            'service:id,title,category,price,duration,icon,color_class',
            'worker:id,name,phone,city,profile_photo',
        ]);

        HomeCareMailer::send(
            $user->email,
            $user->name,
            "Booking #{$refunded->id} Cancelled (90% Refunded)",
            'Booking Cancelled & Refund Processed',
            [
                "Service: {$refunded->service?->title}",
                "Total Paid: ₹{$refunded->total_amount}",
                "10% Platform Fee Deducted: ₹{$refunded->cancellation_fee}",
                "Refunded Amount (90%): ₹{$refunded->refund_amount}",
            ],
            'View My Bookings',
            '/customer/dashboard'
        );

        return response()->json([
            'message' => "Booking cancelled! 10% platform fee (₹{$refunded->cancellation_fee}) deducted and ₹{$refunded->refund_amount} (90%) refunded.",
            'booking' => $refunded,
        ]);
    }

    public function customerConfirmComplete(Request $request, Booking $booking)
    {
        $user = $request->user();
        if (! ($user instanceof User) || $booking->customer_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized booking access.'], 403);
        }

        if ($booking->status !== 'worker_completed' || $booking->payment_status !== 'paid') {
            return response()->json(['message' => 'Worker must mark work as done before you confirm.'], 422);
        }

        $validated = $request->validate([
            'rating' => 'nullable|integer|min:1|max:5',
            'review' => 'nullable|string|max:500',
        ]);

        $completed = $this->finalizeBookingCompletion(
            $booking,
            $validated['rating'] ?? null,
            $validated['review'] ?? null
        );

        $completed->load([
            'service:id,title,category,price,duration,icon,color_class',
            'worker:id,name,phone,city,profile_photo',
        ]);

        return response()->json([
            'message' => 'Work confirmed! 80% payout has been credited to the worker.',
            'booking' => $completed,
        ]);
    }

    public function workerIndex(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        $bookings = Booking::with([
            'service:id,title,category,price,duration,icon,color_class',
            'customer:id,name,phone,city,address',
        ])
            ->where('worker_id', $worker->id)
            ->latest('id')
            ->get();

        $rated = $bookings->where('status', 'completed')->whereNotNull('rating');

        return response()->json([
            'bookings' => $bookings,
            'wallet_balance' => (float) $worker->wallet_balance,
            'rating_summary' => [
                'avg_rating' => $rated->count() > 0 ? round((float) $rated->avg('rating'), 1) : null,
                'reviews_count' => $rated->count(),
            ],
        ]);
    }

    public function workerRespond(Request $request, Booking $booking)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker) || $booking->worker_id !== $worker->id) {
            return response()->json(['message' => 'Unauthorized job access.'], 403);
        }

        if ($worker->status !== 'active') {
            return response()->json(['message' => 'Your account must be approved by Admin first.'], 403);
        }

        if ($booking->status !== 'pending_worker') {
            return response()->json(['message' => 'This job request has already been responded to.'], 422);
        }

        $validated = $request->validate([
            'action' => 'required|in:accept,reject',
        ]);

        if ($validated['action'] === 'accept') {
            $booking->update(['status' => 'in_progress']);
            $msg = 'Job accepted! Customer payment is held in Escrow and job is now running.';
        } else {
            // Worker declined -> 100% full refund to customer
            $booking = $this->refundBooking($booking, 'rejected', 0);
            $msg = "Job declined. Customer's ₹{$booking->refund_amount} (100%) has been automatically refunded.";
        }

        $booking->load([
            'service:id,title,category,price,duration,icon,color_class',
            'customer:id,name,email,phone,city,address',
        ]);

        HomeCareMailer::send(
            $booking->customer?->email,
            $booking->customer?->name ?? 'Customer',
            $validated['action'] === 'accept'
                ? "Worker Accepted Your Booking #{$booking->id}"
                : "Booking #{$booking->id} Declined — 100% Refunded",
            $validated['action'] === 'accept' ? 'Worker Accepted Your Job!' : 'Booking Declined & Refunded',
            $validated['action'] === 'accept'
                ? [
                    "Service: {$booking->service?->title}",
                    "Worker: {$worker->name} ({$worker->phone})",
                    "Schedule: {$booking->scheduled_date} • {$booking->scheduled_time}",
                ]
                : [
                    "Service: {$booking->service?->title}",
                    "{$worker->name} could not take this slot. Your full payment of ₹{$booking->refund_amount} (100%) has been refunded.",
                ],
            'View My Bookings',
            '/customer/dashboard'
        );

        return response()->json([
            'message' => $msg,
            'booking' => $booking,
        ]);
    }

    public function workerMarkDone(Request $request, Booking $booking)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker) || $booking->worker_id !== $worker->id) {
            return response()->json(['message' => 'Unauthorized job access.'], 403);
        }

        if ($booking->status !== 'in_progress' || $booking->payment_status !== 'paid') {
            return response()->json(['message' => 'Only currently running paid jobs can be marked done.'], 422);
        }

        $booking->update([
            'status' => 'worker_completed',
            'worker_completed_at' => now(),
        ]);

        $booking->load([
            'service:id,title,category,price,duration,icon,color_class',
            'customer:id,name,email,phone,city,address',
        ]);

        HomeCareMailer::send(
            $booking->customer?->email,
            $booking->customer?->name ?? 'Customer',
            "Booking #{$booking->id} Marked Done — Please Confirm",
            'Worker Marked Work as Done',
            [
                "Service: {$booking->service?->title}",
                "Worker: {$worker->name} marked your service as completed.",
                'Please open My Bookings to confirm completion and leave a rating.',
            ],
            'Confirm Completion',
            '/customer/dashboard'
        );

        return response()->json([
            'message' => 'Marked as done! Waiting for customer confirmation to release your 80% earning.',
            'booking' => $booking,
        ]);
    }

    public function adminIndex(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $bookings = Booking::with([
            'service:id,title,category,price',
            'customer:id,name,email,phone',
            'worker:id,name,email,phone,wallet_balance',
        ])
            ->latest('id')
            ->get();

        $paid = $bookings->where('payment_status', 'paid');
        $completed = $bookings->where('status', 'completed');
        $refunded = $bookings->where('payment_status', 'refunded');
        $refundTotal = $refunded->sum(fn ($b) => $b->refund_amount > 0 ? (float) $b->refund_amount : (float) $b->total_amount);

        return response()->json([
            'bookings' => $bookings,
            'summary' => [
                'total_bookings' => $bookings->count(),
                'escrow_held' => round((float) $paid->where('status', '!=', 'completed')->sum('total_amount'), 2),
                'refunded_total' => round((float) $refundTotal, 2),
                'cancellation_fees' => round((float) $bookings->sum('cancellation_fee'), 2),
                'platform_commission_20' => round((float) $completed->sum('platform_fee'), 2),
                'worker_payouts_80' => round((float) $completed->sum('worker_earning'), 2),
            ],
        ]);
    }

    public function adminForceComplete(Request $request, Booking $booking)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        if ($booking->status !== 'worker_completed' || $booking->payment_status !== 'paid') {
            return response()->json(['message' => 'Booking must be paid and marked done by worker first.'], 422);
        }

        $completed = $this->finalizeBookingCompletion($booking);
        $completed->load([
            'service:id,title,category,price',
            'customer:id,name,email,phone',
            'worker:id,name,email,phone,wallet_balance',
        ]);

        return response()->json([
            'message' => 'Booking closed by Admin and 80% credited to worker wallet!',
            'booking' => $completed,
        ]);
    }

    public function adminRefund(Request $request, Booking $booking)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        if ($booking->payment_status !== 'paid' || $booking->payout_status === 'credited') {
            return response()->json(['message' => 'Only uncredited Escrow payments can be refunded.'], 422);
        }

        $deductFee = $request->boolean('deduct_fee');
        $cancellationFee = $deductFee ? round((float) $booking->total_amount * 0.10, 2) : 0;

        $refunded = $this->refundBooking($booking, 'refunded', $cancellationFee);
        $refunded->load([
            'service:id,title,category,price',
            'customer:id,name,email,phone',
            'worker:id,name,email,phone,wallet_balance',
        ]);

        HomeCareMailer::send(
            $refunded->customer?->email,
            $refunded->customer?->name ?? 'Customer',
            $deductFee
                ? "Booking #{$refunded->id} Refunded (10% Fee Deducted)"
                : "Booking #{$refunded->id} Refunded by HomeMaintenance",
            $deductFee ? 'Refund Processed (90%)' : 'Full Refund Processed',
            array_filter([
                "Service: {$refunded->service?->title}",
                $deductFee ? "10% Platform Fee Deducted: ₹{$refunded->cancellation_fee}" : null,
                "Refund Amount: ₹{$refunded->refund_amount}",
            ]),
            'View My Bookings',
            '/customer/dashboard'
        );

        return response()->json([
            'message' => $deductFee
                ? "Refunded ₹{$refunded->refund_amount} (10% fee ₹{$refunded->cancellation_fee} deducted) and closed booking."
                : "Refunded ₹{$refunded->refund_amount} to customer and closed booking.",
            'booking' => $refunded,
        ]);
    }

    private function canBook(mixed $user): bool
    {
        return $user instanceof User && in_array($user->role, ['customer', 'admin'], true);
    }

    private function validateBookingInput(Request $request): array
    {
        return $request->validate([
            'service_id' => 'required|exists:services,id',
            'worker_id' => 'required|exists:workers,id',
            'scheduled_date' => 'required|date|after_or_equal:today',
            'scheduled_time' => 'required|string|max:30',
            'contact_phone' => ['required', 'string', 'regex:/^[0-9+\-\s]{10,15}$/'],
            'address' => 'required|string|min:3|max:255',
            'landmark' => 'nullable|string|max:255',
            'city' => 'required|string|min:2|max:100',
            'state' => 'required|string|min:2|max:100',
            'pincode' => ['required', 'string', 'regex:/^[0-9A-Za-z\s-]{4,10}$/'],
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'notes' => 'nullable|string|max:500',
        ], [
            'contact_phone.regex' => 'Please enter a valid 10 to 15 digit contact phone number.',
            'pincode.regex' => 'Please enter a valid pincode (4 to 10 characters).',
        ]);
    }

    private function resolveServiceAndWorker(array $validated): array
    {
        $service = Service::findOrFail($validated['service_id']);
        if (! $service->is_active) {
            abort(response()->json(['message' => 'This service is currently unavailable.'], 422));
        }

        $worker = Worker::findOrFail($validated['worker_id']);
        if ($worker->status !== 'active' || ! in_array($service->category, $worker->categories ?? [], true)) {
            abort(response()->json(['message' => 'Selected worker is not available for this service.'], 422));
        }

        $slotBusy = Booking::where('worker_id', $worker->id)
            ->whereDate('scheduled_date', $validated['scheduled_date'])
            ->where('scheduled_time', $validated['scheduled_time'])
            ->whereIn('status', ['pending_worker', 'in_progress', 'worker_completed'])
            ->exists();

        if ($slotBusy) {
            abort(response()->json([
                'message' => 'This worker already has a booking in that time slot. Please choose another time or worker.',
            ], 422));
        }

        return [$service, $worker];
    }

    private function createBookingRecord(
        User $user,
        Service $service,
        Worker $worker,
        array $data,
        ?string $stripeSessionId = null,
        ?string $stripePaymentIntentId = null
    ): Booking {
        $total = round((float) $service->price, 2);
        $platformFee = round($total * 0.20, 2);
        $workerEarning = round($total - $platformFee, 2);

        $booking = Booking::create([
            'customer_id' => $user->id,
            'worker_id' => $worker->id,
            'service_id' => $service->id,
            'scheduled_date' => $data['scheduled_date'],
            'scheduled_time' => $data['scheduled_time'],
            'contact_phone' => $data['contact_phone'] ?? $user->phone,
            'address' => $data['address'],
            'landmark' => ($data['landmark'] ?? '') !== '' ? $data['landmark'] : null,
            'city' => $data['city'] ?? $user->city,
            'state' => ($data['state'] ?? '') !== '' ? $data['state'] : null,
            'pincode' => $data['pincode'] ?? $user->pincode,
            'latitude' => isset($data['latitude']) && $data['latitude'] !== '' ? (float) $data['latitude'] : null,
            'longitude' => isset($data['longitude']) && $data['longitude'] !== '' ? (float) $data['longitude'] : null,
            'notes' => ($data['notes'] ?? '') !== '' ? $data['notes'] : null,
            'total_amount' => $total,
            'platform_fee' => $platformFee,
            'worker_earning' => $workerEarning,
            'status' => 'pending_worker',
            'payment_status' => 'paid',
            'payout_status' => 'pending',
            'paid_at' => now(),
            'stripe_session_id' => $stripeSessionId,
            'stripe_payment_intent_id' => $stripePaymentIntentId,
        ]);

        $booking->load([
            'service:id,title,category,price,duration,icon,color_class',
            'worker:id,name,phone,city,profile_photo',
            'customer:id,name,email,phone',
        ]);

        HomeCareMailer::send(
            $user->email,
            $user->name,
            "HomeMaintenance Booking Confirmed (#{$booking->id})",
            'Booking Confirmed & Payment Held in Escrow',
            [
                "Service: {$service->title}",
                "Worker: {$worker->name}",
                "Schedule: {$booking->scheduled_date} • {$booking->scheduled_time}",
                "Amount Paid: ₹{$booking->total_amount}",
            ],
            'View Receipt & PDF',
            "/booking/{$booking->id}"
        );

        HomeCareMailer::send(
            $worker->email,
            $worker->name,
            "New Paid Job Request (#{$booking->id})",
            'You Have a New Paid Booking Request!',
            [
                "Service: {$service->title}",
                "Customer: {$user->name}",
                "Schedule: {$booking->scheduled_date} • {$booking->scheduled_time}",
                "Location: {$booking->city} ({$booking->pincode})",
                "Your 80% Share: ₹{$booking->worker_earning}",
            ],
            'Open Worker Dashboard',
            '/worker/dashboard'
        );

        return $booking;
    }

    private function refundBooking(Booking $booking, string $status, float $cancellationFee = 0): Booking
    {
        $total = round((float) $booking->total_amount, 2);
        $fee = round(min($total, max(0, $cancellationFee)), 2);
        $refundAmount = round($total - $fee, 2);

        $stripeRefundId = null;
        $secret = config('services.stripe.secret');

        if ($secret && $booking->stripe_payment_intent_id && ! $booking->stripe_refund_id && $refundAmount > 0) {
            try {
                $stripe = new StripeClient($secret);
                $params = ['payment_intent' => $booking->stripe_payment_intent_id];
                if ($fee > 0) {
                    $params['amount'] = (int) round($refundAmount * 100);
                }
                $refund = $stripe->refunds->create($params);
                $stripeRefundId = $refund->id;
            } catch (\Throwable $e) {
                abort(response()->json([
                    'message' => 'Stripe refund failed: ' . $e->getMessage(),
                ], 422));
            }
        }

        $booking->update([
            'status' => $status,
            'payment_status' => 'refunded',
            'payout_status' => 'refunded',
            'cancellation_fee' => $fee,
            'refund_amount' => $refundAmount,
            'refunded_at' => now(),
            'stripe_refund_id' => $stripeRefundId ?: $booking->stripe_refund_id,
        ]);

        return $booking->fresh();
    }

    private function finalizeBookingCompletion(Booking $booking, ?int $rating = null, ?string $review = null): Booking
    {
        return DB::transaction(function () use ($booking, $rating, $review) {
            $fresh = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

            if ($fresh->payout_status === 'credited') {
                return $fresh;
            }

            $fresh->update([
                'status' => 'completed',
                'payout_status' => 'credited',
                'completed_at' => now(),
                'rating' => $rating,
                'review' => $review,
            ]);

            Worker::where('id', $fresh->worker_id)->increment('wallet_balance', $fresh->worker_earning);

            $done = $fresh->fresh(['service:id,title', 'worker:id,name,email', 'customer:id,name,email']);

            HomeCareMailer::send(
                $done->worker?->email,
                $done->worker?->name ?? 'Worker',
                "₹{$done->worker_earning} Credited to Your HomeMaintenance Wallet!",
                'Job Completed — 80% Earning Credited',
                [
                    "Booking #{$done->id} ({$done->service?->title}) is confirmed complete.",
                    "80% Credited to Wallet: ₹{$done->worker_earning}",
                ],
                'Withdraw Earnings',
                '/worker/dashboard'
            );

            HomeCareMailer::send(
                $done->customer?->email,
                $done->customer?->name ?? 'Customer',
                "HomeMaintenance Booking #{$done->id} Completed",
                'Thank You for Choosing HomeMaintenance!',
                [
                    "Service: {$done->service?->title} by {$done->worker?->name}",
                    "Amount Paid: ₹{$done->total_amount}",
                ],
                'Download Receipt PDF',
                "/booking/{$done->id}"
            );

            return $done;
        });
    }
}
