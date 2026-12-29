<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'worker_id',
        'service_id',
        'scheduled_date',
        'scheduled_time',
        'contact_phone',
        'address',
        'landmark',
        'city',
        'state',
        'pincode',
        'latitude',
        'longitude',
        'notes',
        'total_amount',
        'platform_fee',
        'worker_earning',
        'cancellation_fee',
        'refund_amount',
        'status',
        'payment_status',
        'payout_status',
        'paid_at',
        'worker_completed_at',
        'completed_at',
        'refunded_at',
        'stripe_session_id',
        'stripe_payment_intent_id',
        'stripe_refund_id',
        'rating',
        'review',
    ];

    protected $casts = [
        'scheduled_date' => 'date:Y-m-d',
        'total_amount' => 'float',
        'platform_fee' => 'float',
        'worker_earning' => 'float',
        'cancellation_fee' => 'float',
        'refund_amount' => 'float',
        'latitude' => 'float',
        'longitude' => 'float',
        'rating' => 'integer',
        'paid_at' => 'datetime',
        'worker_completed_at' => 'datetime',
        'completed_at' => 'datetime',
        'refunded_at' => 'datetime',
    ];

    public function customer()
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function worker()
    {
        return $this->belongsTo(Worker::class, 'worker_id');
    }

    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
