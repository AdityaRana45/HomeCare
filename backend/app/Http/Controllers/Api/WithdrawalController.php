<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Withdrawal;
use App\Models\Worker;
use App\Services\HomeCareMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WithdrawalController extends Controller
{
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
            'method' => 'required|in:upi,bank',
            'upi_id' => 'required_if:method,upi|nullable|string|min:4|max:120',
            'account_holder_name' => 'required_if:method,bank|nullable|string|min:2|max:120',
            'account_number' => 'required_if:method,bank|nullable|string|min:6|max:40',
            'ifsc_code' => 'required_if:method,bank|nullable|string|min:4|max:20',
        ]);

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
            'message' => "Withdrawal request of ₹{$amount} submitted! Admin will transfer it soon.",
            'withdrawal' => $result['withdrawal'],
            'wallet_balance' => $result['wallet_balance'],
        ], 201);
    }

    public function adminIndex(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Access denied. Admins only.'], 403);
        }

        $withdrawals = Withdrawal::with('worker:id,name,email,phone,wallet_balance')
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
            'transaction_ref' => 'nullable|string|max:120',
            'admin_note' => 'nullable|string|max:255',
        ]);

        $updated = DB::transaction(function () use ($withdrawal, $validated) {
            $locked = Withdrawal::where('id', $withdrawal->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== 'pending') {
                abort(response()->json([
                    'message' => 'This withdrawal request has already been processed.',
                ], 422));
            }

            if ($validated['action'] === 'pay') {
                $locked->update([
                    'status' => 'paid',
                    'transaction_ref' => ($validated['transaction_ref'] ?? '') !== '' ? $validated['transaction_ref'] : null,
                    'admin_note' => ($validated['admin_note'] ?? '') !== '' ? $validated['admin_note'] : null,
                    'paid_at' => now(),
                ]);
            } else {
                $locked->update([
                    'status' => 'rejected',
                    'admin_note' => ($validated['admin_note'] ?? '') !== '' ? $validated['admin_note'] : 'Details could not be verified.',
                ]);

                Worker::where('id', $locked->worker_id)->increment('wallet_balance', $locked->amount);
            }

            return $locked->fresh('worker:id,name,email,phone,wallet_balance');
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
                    $updated->transaction_ref ? "UTR / Reference: {$updated->transaction_ref}" : null,
                ])
                : [
                    "Your withdrawal of ₹{$updated->amount} was rejected and returned to your HomeCare wallet.",
                    'Reason: ' . ($updated->admin_note ?: 'Please verify your UPI/bank details.'),
                ],
            'Open Earnings',
            '/worker/dashboard'
        );

        return response()->json([
            'message' => $validated['action'] === 'pay'
                ? "Marked ₹{$updated->amount} withdrawal as Paid!"
                : "Withdrawal rejected and ₹{$updated->amount} returned to worker's wallet.",
            'withdrawal' => $updated,
        ]);
    }
}
