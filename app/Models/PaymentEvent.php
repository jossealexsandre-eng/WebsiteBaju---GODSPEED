<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'payment_id',
        'provider',
        'provider_event_key',
        'request_id',
        'invoice_number',
        'status',
        'payload_hash',
        'validated',
        'payload_redacted',
        'received_at',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'validated' => 'boolean',
            'payload_redacted' => 'array',
            'received_at' => 'datetime',
            'processed_at' => 'datetime',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
