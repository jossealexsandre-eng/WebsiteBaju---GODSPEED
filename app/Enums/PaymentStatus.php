<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case FailedAttempt = 'failed_attempt';
    case Expired = 'expired';
    case NeedsReview = 'needs_review';
}
