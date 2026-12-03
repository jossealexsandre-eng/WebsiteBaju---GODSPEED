<?php

namespace App\Services\Payment;

use Illuminate\Support\Carbon;

class DokuSignature
{
    public static function digest(string $rawBody): string
    {
        return base64_encode(hash('sha256', $rawBody, true));
    }

    public static function signPost(
        string $clientId,
        string $requestId,
        string $timestamp,
        string $requestTarget,
        string $digest,
        string $secretKey,
    ): string {
        $component = implode("\n", [
            "Client-Id:{$clientId}",
            "Request-Id:{$requestId}",
            "Request-Timestamp:{$timestamp}",
            "Request-Target:{$requestTarget}",
            "Digest:{$digest}",
        ]);

        return 'HMACSHA256='.base64_encode(hash_hmac('sha256', $component, $secretKey, true));
    }

    public static function signGet(
        string $clientId,
        string $requestId,
        string $timestamp,
        string $requestTarget,
        string $secretKey,
    ): string {
        $component = implode("\n", [
            "Client-Id:{$clientId}",
            "Request-Id:{$requestId}",
            "Request-Timestamp:{$timestamp}",
            "Request-Target:{$requestTarget}",
        ]);

        return 'HMACSHA256='.base64_encode(hash_hmac('sha256', $component, $secretKey, true));
    }

    /**
     * Verify incoming DOKU Non-SNAP webhook signature against the unmodified raw body.
     *
     * @return array{valid: bool, reason: ?string}
     */
    public static function verifyWebhook(
        string $rawBody,
        ?string $headerClientId,
        ?string $headerRequestId,
        ?string $headerTimestamp,
        ?string $headerSignature,
        string $requestTarget,
        string $expectedClientId,
        string $secretKey,
        int $replayWindowSeconds = 900,
    ): array {
        if (! $headerClientId || ! $headerRequestId || ! $headerTimestamp || ! $headerSignature) {
            return ['valid' => false, 'reason' => 'missing_headers'];
        }

        if ($expectedClientId === '' || $secretKey === '') {
            return ['valid' => false, 'reason' => 'gateway_unconfigured'];
        }

        if (! hash_equals($expectedClientId, $headerClientId)) {
            return ['valid' => false, 'reason' => 'client_id_mismatch'];
        }

        try {
            $parsedTs = Carbon::parse($headerTimestamp)->utc();
        } catch (\Throwable) {
            return ['valid' => false, 'reason' => 'invalid_timestamp'];
        }

        if (abs(now()->utc()->diffInSeconds($parsedTs, false)) > $replayWindowSeconds) {
            return ['valid' => false, 'reason' => 'timestamp_out_of_window'];
        }

        $digest = self::digest($rawBody);
        $expectedSignature = self::signPost(
            $headerClientId,
            $headerRequestId,
            $headerTimestamp,
            $requestTarget,
            $digest,
            $secretKey,
        );

        if (! hash_equals($expectedSignature, $headerSignature)) {
            return ['valid' => false, 'reason' => 'signature_mismatch'];
        }

        return ['valid' => true, 'reason' => null];
    }
}
