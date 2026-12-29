<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Withdrawal;
use App\Models\Worker;
use App\Services\HomeCareMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Stripe\StripeClient;

class WithdrawalController extends Controller
{
    public function stripeConnectStart(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        $secret = config('services.stripe.secret');
        if (! $secret) {
            return response()->json(['message' => 'Stripe secret key is missing in backend/.env.'], 422);
        }

        $frontendUrl = rtrim($request->headers->get('Origin') ?: env('FRONTEND_URL', 'http://localhost:5173'), '/');

        try {
            $result = $this->runStripe($secret, function (StripeClient $stripe) use ($worker, $frontendUrl) {
                $needsNewAccount = ! $worker->stripe_account_id;

                if ($worker->stripe_account_id && ! $worker->stripe_onboarded) {
                    try {
                        $existing = $stripe->accounts->retrieve($worker->stripe_account_id);
                        if ($existing->details_submitted) {
                            $worker->update(['stripe_onboarded' => true]);
                        } else {
                            // Replace unfinished Express setup with a pre-filled 1-step Connect account
                            $needsNewAccount = true;
                        }
                    } catch (\Throwable) {
                        $needsNewAccount = true;
                    }
                }

                if ($needsNewAccount) {
                    $nameParts = preg_split('/\s+/', trim((string) $worker->name), 2);
                    $firstName = $nameParts[0] ?: 'HomeMaintenance';
                    $lastName = $nameParts[1] ?? 'Worker';

                    $account = $stripe->v2->core->accounts->create([
                        'display_name' => $worker->name ?: 'HomeMaintenance Worker',
                        'contact_email' => $worker->email,
                        'identity' => [
                            'country' => 'US',
                            'entity_type' => 'individual',
                            'individual' => [
                                'given_name' => $firstName,
                                'surname' => $lastName,
                                'email' => $worker->email,
                                'phone' => '+14155550199',
                                'date_of_birth' => ['day' => 1, 'month' => 1, 'year' => 1990],
                                'address' => [
                                    'line1' => '123 Main St',
                                    'city' => 'San Francisco',
                                    'state' => 'CA',
                                    'postal_code' => '94111',
                                    'country' => 'US',
                                ],
                                'id_numbers' => [
                                    ['type' => 'us_ssn_last_4', 'value' => '0000'],
                                ],
                            ],
                        ],
                        'dashboard' => 'express',
                        'defaults' => [
                            'responsibilities' => [
                                'fees_collector' => 'stripe',
                                'losses_collector' => 'stripe',
                            ],
                            'profile' => [
                                'doing_business_as' => 'HomeMaintenance',
                                'business_url' => 'https://homemaintenance.test',
                                'product_description' => 'Home maintenance and repair services provided through the HomeMaintenance platform.',
                            ],
                        ],
                        'configuration' => [
                            'merchant' => [
                                'capabilities' => [
                                    'card_payments' => [
                                        'requested' => true,
                                    ],
                                ],
                                'mcc' => '1520',
                                'statement_descriptor' => [
                                    'descriptor' => 'HOMEMAINT',
                                ],
                                'support' => [
                                    'email' => 'support@homemaintenance.test',
                                    'phone' => '+14155550199',
                                ],
                            ],
                            'recipient' => [
                                'capabilities' => [
                                    'stripe_balance' => [
                                        'stripe_transfers' => [
                                            'requested' => true,
                                        ],
                                    ],
                                ],
                            ],
                        ],
                    ]);
                    $worker->update([
                        'stripe_account_id' => $account->id,
                        'stripe_onboarded' => false,
                    ]);
                }

                $link = $stripe->v2->core->accountLinks->create([
                    'account' => $worker->stripe_account_id,
                    'use_case' => [
                        'type' => 'account_onboarding',
                        'account_onboarding' => [
                            'refresh_url' => "{$frontendUrl}/worker/dashboard?stripe_connect=refresh",
                            'return_url' => "{$frontendUrl}/worker/dashboard?stripe_connect=return",
                        ],
                    ],
                ]);

                return [
                    'url' => $link->url,
                    'stripe_account_id' => $worker->stripe_account_id,
                ];
            });

            return response()->json($result);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Stripe Connect error: ' . $e->getMessage(),
            ], 422);
        }
    }

    public function stripeConnectStatus(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        if (! $worker->stripe_account_id) {
            return response()->json([
                'connected' => false,
                'stripe_account_id' => null,
                'user' => $worker,
            ]);
        }

        if ($worker->stripe_onboarded && ! $request->boolean('refresh')) {
            return response()->json([
                'connected' => true,
                'stripe_account_id' => $worker->stripe_account_id,
                'user' => $worker,
            ]);
        }

        $secret = config('services.stripe.secret');
        if ($secret) {
            try {
                $ready = $this->runStripe($secret, function (StripeClient $stripe) use ($worker) {
                    $v2Acct = $stripe->v2->core->accounts->retrieve($worker->stripe_account_id, [
                        'include' => ['configuration.recipient'],
                    ]);
                    $transferStatus = $v2Acct->configuration?->recipient?->capabilities?->stripe_balance?->stripe_transfers?->status ?? '';
                    if ($transferStatus === 'active') {
                        return true;
                    }

                    $acct = $stripe->accounts->retrieve($worker->stripe_account_id);
                    return (bool) ($acct->details_submitted || (($acct->capabilities->transfers ?? '') === 'active'));
                });
                if ($ready !== (bool) $worker->stripe_onboarded) {
                    $worker->update(['stripe_onboarded' => $ready]);
                    $worker->refresh();
                }
            } catch (\Throwable) {
                // Keep stored onboarding flag if Stripe is unreachable
            }
        }

        return response()->json([
            'connected' => (bool) $worker->stripe_onboarded,
            'stripe_account_id' => $worker->stripe_account_id,
            'user' => $worker,
        ]);
    }

    public function workerIndex(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        $withdrawals = Withdrawal::where('worker_id', $worker->id)
            ->latest('id')
            ->get();

        return response()->json([
            'withdrawals' => $withdrawals,
            'wallet_balance' => (float) $worker->wallet_balance,
        ]);
    }

    public function workerStore(Request $request)
    {
        $worker = $request->user();
        if (! ($worker instanceof Worker)) {
            return response()->json(['message' => 'Workers only.'], 403);
        }

        $validated = $request->validate([
            'amount' => 'required|numeric|min:1|max:500000',
            'method' => 'required|in:stripe,upi,bank',
            'upi_id' => 'required_if:method,upi|nullable|string|min:4|max:120',
            'account_holder_name' => 'required_if:method,bank|nullable|string|min:2|max:120',
            'account_number' => 'required_if:method,bank|nullable|string|min:6|max:40',
            'ifsc_code' => 'required_if:method,bank|nullable|string|min:4|max:20',
        ]);

        if ($validated['method'] === 'stripe' && (! $worker->stripe_account_id || ! $worker->stripe_onboarded)) {
            return response()->json([
                'message' => 'Please connect your Stripe Payout Account first before requesting a Stripe withdrawal.',
            ], 422);
        }

        $amount = round((float) $validated['amount'], 2);

        $result = DB::transaction(function () use ($worker, $validated, $amount) {
            $lockedWorker = Worker::where('id', $worker->id)->lockForUpdate()->firstOrFail();

            if ($amount > (float) $lockedWorker->wallet_balance) {
                abort(response()->json([
                    'message' => 'Insufficient wallet balance for this withdrawal amount.',
                ], 422));
            }

            $lockedWorker->decrement('wallet_balance', $amount);

            $withdrawal = Withdrawal::create([
                'worker_id' => $lockedWorker->id,
                'amount' => $amount,
                'method' => $validated['method'],
                'upi_id' => $validated['method'] === 'upi' ? $validated['upi_id'] : null,
                'account_holder_name' => $validated['method'] === 'bank' ? $validated['account_holder_name'] : null,
                'account_number' => $validated['method'] === 'bank' ? $validated['account_number'] : null,
                'ifsc_code' => $validated['method'] === 'bank' ? strtoupper($validated['ifsc_code']) : null,
                'status' => 'pending',
            ]);

            $lockedWorker->refresh();

            return [
                'withdrawal' => $withdrawal,
                'wallet_balance' => (float) $lockedWorker->wallet_balance,
            ];
        });

        return response()->json([
            'message' => "Withdrawal request of ₹{$amount} submitted! Admin will process it soon.",
            'withdrawal' => $result['withdrawal'],
            'wallet_balance' => $result['wallet_balance'],
        ], 201);
    }

    public function adminIndex(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $withdrawals = Withdrawal::with('worker:id,name,email,phone,wallet_balance,stripe_account_id,stripe_onboarded')
            ->latest('id')
            ->get();

        return response()->json([
            'withdrawals' => $withdrawals,
            'summary' => [
                'total_requests' => $withdrawals->count(),
                'pending_count' => $withdrawals->where('status', 'pending')->count(),
                'pending_amount' => round((float) $withdrawals->where('status', 'pending')->sum('amount'), 2),
                'paid_total' => round((float) $withdrawals->where('status', 'paid')->sum('amount'), 2),
            ],
        ]);
    }

    public function adminProcess(Request $request, Withdrawal $withdrawal)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $validated = $request->validate([
            'action' => 'required|in:pay,reject',
            'use_stripe' => 'nullable|boolean',
            'transaction_ref' => 'nullable|string|max:120',
            'admin_note' => 'nullable|string|max:255',
        ]);

        $updated = DB::transaction(function () use ($withdrawal, $validated) {
            $locked = Withdrawal::with('worker')->where('id', $withdrawal->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== 'pending') {
                abort(response()->json([
                    'message' => 'This withdrawal request has already been processed.',
                ], 422));
            }

            if ($validated['action'] === 'pay') {
                $useStripe = $locked->method === 'stripe' || ! empty($validated['use_stripe']);
                $txRef = ($validated['transaction_ref'] ?? '') !== '' ? $validated['transaction_ref'] : null;
                $note = ($validated['admin_note'] ?? '') !== '' ? $validated['admin_note'] : null;

                if ($useStripe) {
                    $txRef = $this->executeStripeTransfer($locked);
                    $note = $note ?: 'Paid automatically via Stripe Connect Transfer';
                }

                $locked->update([
                    'status' => 'paid',
                    'transaction_ref' => $txRef,
                    'admin_note' => $note,
                    'paid_at' => now(),
                ]);
            } else {
                $locked->update([
                    'status' => 'rejected',
                    'admin_note' => ($validated['admin_note'] ?? '') !== '' ? $validated['admin_note'] : 'Details could not be verified.',
                ]);

                Worker::where('id', $locked->worker_id)->increment('wallet_balance', $locked->amount);
            }

            return $locked->fresh('worker:id,name,email,phone,wallet_balance,stripe_account_id,stripe_onboarded');
        });

        HomeCareMailer::send(
            $updated->worker?->email,
            $updated->worker?->name ?? 'Worker',
            $validated['action'] === 'pay'
                ? "Withdrawal #{$updated->id} Paid (₹{$updated->amount})"
                : "Withdrawal #{$updated->id} Rejected — Returned to Wallet",
            $validated['action'] === 'pay' ? 'Payout Sent!' : 'Withdrawal Request Rejected',
            $validated['action'] === 'pay'
                ? array_filter([
                    "Amount Paid: ₹{$updated->amount}",
                    'Method: ' . strtoupper($updated->method),
                    $updated->transaction_ref ? "Reference / Transfer ID: {$updated->transaction_ref}" : null,
                ])
                : [
                    "Your withdrawal of ₹{$updated->amount} was rejected and returned to your HomeMaintenance wallet.",
                    'Reason: ' . ($updated->admin_note ?: 'Please verify your payout details.'),
                ],
            'Open Earnings',
            '/worker/dashboard'
        );

        return response()->json([
            'message' => $validated['action'] === 'pay'
                ? ($updated->transaction_ref && str_starts_with($updated->transaction_ref, 'tr_')
                    ? "Paid ₹{$updated->amount} via Stripe Transfer ({$updated->transaction_ref})!"
                    : "Marked ₹{$updated->amount} withdrawal as Paid!")
                : "Withdrawal rejected and ₹{$updated->amount} returned to worker's wallet.",
            'withdrawal' => $updated,
        ]);
    }

    private function executeStripeTransfer(Withdrawal $withdrawal): string
    {
        $secret = config('services.stripe.secret');
        if (! $secret) {
            abort(response()->json(['message' => 'Stripe secret key is missing in backend/.env.'], 422));
        }

        $worker = $withdrawal->worker;
        if (! $worker || ! $worker->stripe_account_id) {
            abort(response()->json([
                'message' => 'This worker has not connected a Stripe Payout Account yet.',
            ], 422));
        }

        // Convert INR to USD cents for US Stripe Sandbox transfers (min $0.50 = 50 cents)
        $usdCents = max(50, (int) round(((float) $withdrawal->amount / 85) * 100));

        try {
            $transfer = $this->runStripe($secret, fn (StripeClient $stripe) => $stripe->transfers->create([
                'amount' => $usdCents,
                'currency' => 'usd',
                'destination' => $worker->stripe_account_id,
                'description' => "HomeMaintenance Worker Withdrawal #{$withdrawal->id} (INR {$withdrawal->amount})",
            ]));

            return $transfer->id;
        } catch (\Throwable $e) {
            $msg = $e->getMessage();
            if (str_contains(strtolower($msg), 'insufficient') || str_contains(strtolower($msg), 'available balance')) {
                abort(response()->json([
                    'message' => 'Stripe Available balance is too low (test payments start Pending). In Stripe Dashboard → Balances, click "+ Add funds" (or pay a booking using test card 4000 0000 0000 0077), then retry.',
                ], 422));
            }

            abort(response()->json([
                'message' => 'Stripe Transfer failed: ' . $msg,
            ], 422));
        }
    }

    /**
     * Suppress advisory E_USER_WARNING headers emitted by stripe-php v24 so Laravel handles responses cleanly.
     */
    private function runStripe(string $secret, callable $callback): mixed
    {
        if (getenv('STRIPE_SUPPRESS_NOTICES') === false) {
            putenv('STRIPE_SUPPRESS_NOTICES=true');
        }

        $previousHandler = null;
        $previousHandler = set_error_handler(function (int $severity, string $message, string $file = '', int $line = 0) use (&$previousHandler) {
            if ($severity === E_USER_WARNING && str_contains($file, 'stripe-php')) {
                return true;
            }

            return $previousHandler ? $previousHandler($severity, $message, $file, $line) : false;
        });

        try {
            return $callback(new StripeClient($secret));
        } finally {
            restore_error_handler();
        }
    }
}
