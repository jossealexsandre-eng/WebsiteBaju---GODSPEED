<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Cart\CartService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function __construct(private readonly CartService $cartService) {}

    public function create(Request $request): Response
    {
        $fromCheckout = $request->query('intent') === 'checkout'
            || str_contains((string) $request->session()->get('url.intended', ''), '/checkout');

        return Inertia::render('auth/register', [
            'fromCheckout' => $fromCheckout,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class],
            'phone' => ['nullable', 'string', 'max:32'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        // Public registration always creates a customer role; admin accounts are CLI-only.
        $user = new User;
        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->phone = $validated['phone'] ?? null;
        $user->password = Hash::make($validated['password']);
        $user->role = 'customer';
        $user->status = 'active';
        $user->save();

        event(new Registered($user));

        $notices = $this->cartService->mergeGuestCartIntoUser($request, $user);

        Auth::login($user);
        $request->session()->regenerate();

        $redirect = redirect()->intended(route('account.index', absolute: false));

        if ($notices !== []) {
            $redirect->with('notices', $notices);
        }

        return $redirect->with('success', 'Akun berhasil dibuat. Selamat datang di GodSpeed.');
    }
}
