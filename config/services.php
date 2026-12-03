<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'doku' => [
        'env' => env('DOKU_ENV', 'sandbox'),
        'client_id' => env('DOKU_CLIENT_ID'),
        'secret_key' => env('DOKU_SECRET_KEY'),
        'notification_url' => env('DOKU_NOTIFICATION_URL'),
        'payment_due_minutes' => (int) env('DOKU_PAYMENT_DUE_MINUTES', 60),
        'replay_window_seconds' => (int) env('DOKU_REPLAY_WINDOW_SECONDS', 900),
        'sandbox_base_url' => 'https://api-sandbox.doku.com',
        'production_base_url' => 'https://api.doku.com',
    ],

    'godspeed' => [
        'store_mode' => env('GODSPEED_STORE_MODE', 'demo'),
        'reservation_ttl_minutes' => (int) env('GODSPEED_RESERVATION_TTL_MINUTES', 60),
    ],

];
