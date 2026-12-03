<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Models\Address;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AddressController extends Controller
{
    public function index(Request $request): Response
    {
        $addresses = Address::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        return Inertia::render('account/addresses', [
            'addresses' => $addresses,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'label' => ['required', 'string', 'max:64'],
            'recipient_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32'],
            'province' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'district' => ['required', 'string', 'max:100'],
            'postal_code' => ['required', 'string', 'max:16'],
            'detail' => ['required', 'string', 'max:500'],
            'is_default' => ['boolean'],
        ]);

        $user = $request->user();
        $makeDefault = (bool) ($validated['is_default'] ?? false) || ! $user->addresses()->exists();

        if ($makeDefault) {
            $user->addresses()->update(['is_default' => false]);
        }

        $user->addresses()->create([
            ...$validated,
            'is_default' => $makeDefault,
        ]);

        return back()->with('success', 'Alamat pengiriman ditambahkan.');
    }

    public function update(Request $request, Address $address): RedirectResponse
    {
        Gate::authorize('manage', $address);

        $validated = $request->validate([
            'label' => ['required', 'string', 'max:64'],
            'recipient_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32'],
            'province' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'district' => ['required', 'string', 'max:100'],
            'postal_code' => ['required', 'string', 'max:16'],
            'detail' => ['required', 'string', 'max:500'],
            'is_default' => ['boolean'],
        ]);

        if (! empty($validated['is_default'])) {
            $request->user()->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
        }

        $address->update($validated);

        return back()->with('success', 'Alamat pengiriman diperbarui.');
    }

    public function destroy(Address $address): RedirectResponse
    {
        Gate::authorize('manage', $address);

        $wasDefault = $address->is_default;
        $userId = $address->user_id;
        $address->delete();

        if ($wasDefault) {
            Address::query()->where('user_id', $userId)->latest()->first()?->update(['is_default' => true]);
        }

        return back()->with('success', 'Alamat dihapus.');
    }
}
