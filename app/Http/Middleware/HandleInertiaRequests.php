<?php

namespace App\Http\Middleware;

use App\Models\Category;
use App\Models\Collection;
use App\Models\SiteSection;
use App\Models\Wishlist;
use App\Services\Cart\CartService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function __construct(private readonly CartService $cartService) {}

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $isAdminArea = $request->is('admin') || $request->is('admin/*');

        $announcement = SiteSection::query()
            ->where('key', 'announcement_bar')
            ->where('is_active', true)
            ->first();

        return [
            ...parent::share($request),
            'name' => config('app.name', 'GodSpeed.'),
            'storeMode' => $isAdminArea ? config('services.godspeed.store_mode', 'production') : null,
            'dokuEnv' => $isAdminArea ? config('services.doku.env', 'sandbox') : null,
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role,
                    'status' => $user->status,
                ] : null,
            ],
            'nav' => fn () => [
                'categories' => Category::query()
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['id', 'name', 'slug']),
                'collections' => Collection::query()
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['id', 'name', 'slug']),
                'announcement' => $announcement ? [
                    'title' => $announcement->title,
                    'cta_label' => $announcement->cta_label,
                    'cta_url' => $announcement->cta_url,
                ] : null,
            ],
            'cart' => fn () => $isAdminArea ? null : $this->cartService->serializeCart($request),
            'wishlistIds' => fn () => $user
                ? Wishlist::query()->where('user_id', $user->id)->pluck('product_id')->all()
                : [],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'notices' => fn () => $request->session()->get('notices', []),
            ],
        ];
    }
}
