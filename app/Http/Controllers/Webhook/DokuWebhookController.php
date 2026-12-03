<?php

namespace App\Http\Controllers\Webhook;

use App\Http\Controllers\Controller;
use App\Services\Payment\DokuCheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DokuWebhookController extends Controller
{
    public function __construct(private readonly DokuCheckoutService $doku) {}

    public function handle(Request $request): JsonResponse
    {
        $result = $this->doku->handleWebhookNotification($request);

        return response()->json($result['body'], $result['http_status']);
    }
}
