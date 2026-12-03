<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\Cart\CartService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function __construct(private readonly CartService $cartService) {}

    public function create(Request $request): Response
    {
        $fromCheckout = $request->query('intent') === 'checkout'
            || str_contains((string) $request->session()->get('url.intended', ''), '/checkout');

        return Inertia::render('auth/login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => $request->session()->get('status'),
            'fromCheckout' => $fromCheckout,
        ]);
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $user = $request->user();
        if ($user && $user->status !== 'active') {
            Auth::guard('web')->logout();

            return back()->withErrors([
                'email' => 'Akun Anda sedang dinonaktifkan. Hubungi layanan pelanggan.',
            ]);
        }

        $notices = $user ? $this->cartService->mergeGuestCartIntoUser($request, $user) : [];

        $request->session()->regenerate();

        $defaultTarget = $user?->isAdmin()
            ? route('admin.dashboard', absolute: false)
            : route('account.index', absolute: false);

        $redirect = redirect()->intended($defaultTarget);

        if ($notices !== []) {
            $redirect->with('notices', $notices);
        }

        return $redirect;
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
