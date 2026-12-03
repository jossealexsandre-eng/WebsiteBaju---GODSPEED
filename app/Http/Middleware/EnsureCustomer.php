<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCustomer
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            // Preserve guest checkout intent and route to registration first per PRD FR-04.
            $request->session()->put('url.intended', $request->fullUrl());

            return redirect()->route('register', ['intent' => 'checkout']);
        }

        if ($user->status !== 'active') {
            abort(403, 'Akun Anda sedang dinonaktifkan.');
        }

        return $next($request);
    }
}
