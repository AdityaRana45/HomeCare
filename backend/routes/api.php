<?php

use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ContactUsController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\WithdrawalController;
use App\Http\Controllers\Api\WorkerProfileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json(['message' => 'HomeMaintenance API is connected!']);
});

Route::middleware('throttle:15,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    Route::post('/contact-us', [ContactUsController::class, 'store']);
});

Route::middleware('throttle:120,1')->group(function () {
    Route::get('/services', [ServiceController::class, 'index']);
    Route::get('/services/{service}/workers', [BookingController::class, 'workersForService']);
});

Route::middleware(['auth:sanctum', 'throttle:180,1'])->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/worker/profile', [WorkerProfileController::class, 'show']);
    Route::post('/worker/profile', [WorkerProfileController::class, 'store']);
    Route::post('/worker/profile/send-password-otp', [AuthController::class, 'sendWorkerPasswordOtp']);
    Route::post('/worker/profile/update-password', [AuthController::class, 'updateWorkerPasswordWithOtp']);

    Route::get('/customer/bookings', [BookingController::class, 'customerIndex']);
    Route::put('/customer/profile', [AuthController::class, 'updateCustomerProfile']);
    Route::post('/customer/profile/password', [AuthController::class, 'updateCustomerPassword']);
    Route::post('/customer/profile/send-password-otp', [AuthController::class, 'sendCustomerPasswordOtp']);
    Route::post('/customer/profile/update-password', [AuthController::class, 'updateCustomerPasswordWithOtp']);
    Route::get('/customer/bookings/{booking}', [BookingController::class, 'customerShow']);
    Route::post('/customer/bookings', [BookingController::class, 'store']);
    Route::post('/customer/bookings/checkout', [BookingController::class, 'stripeCheckout']);
    Route::post('/customer/bookings/confirm-stripe', [BookingController::class, 'confirmStripeCheckout']);
    Route::post('/customer/bookings/{booking}/cancel', [BookingController::class, 'customerCancel']);
    Route::post('/customer/bookings/{booking}/confirm-complete', [BookingController::class, 'customerConfirmComplete']);

    Route::get('/worker/bookings', [BookingController::class, 'workerIndex']);
    Route::post('/worker/bookings/{booking}/respond', [BookingController::class, 'workerRespond']);
    Route::post('/worker/bookings/{booking}/mark-done', [BookingController::class, 'workerMarkDone']);
    Route::get('/worker/withdrawals', [WithdrawalController::class, 'workerIndex']);
    Route::post('/worker/withdrawals', [WithdrawalController::class, 'workerStore']);
    Route::post('/worker/stripe/connect', [WithdrawalController::class, 'stripeConnectStart']);
    Route::get('/worker/stripe/status', [WithdrawalController::class, 'stripeConnectStatus']);

    Route::get('/admin/bookings', [BookingController::class, 'adminIndex']);
    Route::post('/admin/bookings/{booking}/force-complete', [BookingController::class, 'adminForceComplete']);
    Route::post('/admin/bookings/{booking}/refund', [BookingController::class, 'adminRefund']);
    Route::get('/admin/withdrawals', [WithdrawalController::class, 'adminIndex']);
    Route::post('/admin/withdrawals/{withdrawal}/process', [WithdrawalController::class, 'adminProcess']);

    Route::get('/admin/users', [AdminUserController::class, 'index']);
    Route::put('/admin/users/{user}', [AdminUserController::class, 'update']);
    Route::delete('/admin/users/{user}', [AdminUserController::class, 'destroy']);
    Route::put('/admin/profile', [AdminUserController::class, 'updateProfile']);
    Route::post('/admin/profile/send-password-otp', [AdminUserController::class, 'sendPasswordOtp']);
    Route::post('/admin/profile/update-password', [AdminUserController::class, 'updatePasswordWithOtp']);
    Route::put('/admin/workers/{worker}', [AdminUserController::class, 'updateWorker']);
    Route::delete('/admin/workers/{worker}', [AdminUserController::class, 'destroyWorker']);
    Route::get('/admin/contact-us', [ContactUsController::class, 'index']);
    Route::post('/admin/contact-us/{contactUs}/reply', [ContactUsController::class, 'reply']);
    Route::delete('/admin/contact-us/{contactUs}', [ContactUsController::class, 'destroy']);

    Route::get('/admin/services', [ServiceController::class, 'adminIndex']);
    Route::post('/admin/services', [ServiceController::class, 'store']);
    Route::put('/admin/services/{service}', [ServiceController::class, 'update']);
    Route::delete('/admin/services/{service}', [ServiceController::class, 'destroy']);
});

