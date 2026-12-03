<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\Promotion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PromotionController extends Controller
{
    public function promotions(): Response
    {
        return Inertia::render('admin/promotions/index', [
            'promotions' => Promotion::query()
                ->with('products:id,name')
                ->latest('id')
                ->get()
                ->map(fn (Promotion $p) => [
                    ...$p->toArray(),
                    'product_ids' => $p->products->pluck('id')->all(),
                    'is_currently_live' => $p->is_active && $p->starts_at <= now() && $p->ends_at >= now(),
                ]),
            'products' => Product::query()->where('status', '!=', 'archived')->orderBy('name')->get(['id', 'name', 'base_price']),
        ]);
    }

    public function storePromotion(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'kind' => ['required', 'in:flash,sale'],
            'banner_text' => ['nullable', 'string', 'max:255'],
            'discount_type' => ['required', 'in:percent,fixed'],
            'discount_value' => ['required', 'integer', 'min:1'],
            'priority' => ['integer', 'min:0'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'is_active' => ['boolean'],
            'usage_cap' => ['nullable', 'integer', 'min:1'],
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['integer', 'exists:products,id'],
        ]);

        $slug = Str::slug($validated['name']).'-'.strtolower(Str::random(4));
        $promo = Promotion::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'kind' => $validated['kind'],
            'banner_text' => $validated['banner_text'] ?? null,
            'discount_type' => $validated['discount_type'],
            'discount_value' => $validated['discount_type'] === 'percent' ? min(90, $validated['discount_value']) : $validated['discount_value'],
            'priority' => (int) ($validated['priority'] ?? 10),
            'starts_at' => $validated['starts_at'],
            'ends_at' => $validated['ends_at'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'usage_cap' => $validated['usage_cap'] ?? null,
        ]);

        $promo->products()->sync($validated['product_ids']);

        AuditLog::record($request->user()->id, 'promotion.created', Promotion::class, $promo->id, null, $promo->only(['name', 'kind', 'discount_value']));

        return back()->with('success', 'Promosi berhasil dibuat.');
    }

    public function updatePromotion(Request $request, Promotion $promotion): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'kind' => ['required', 'in:flash,sale'],
            'banner_text' => ['nullable', 'string', 'max:255'],
            'discount_type' => ['required', 'in:percent,fixed'],
            'discount_value' => ['required', 'integer', 'min:1'],
            'priority' => ['integer', 'min:0'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'is_active' => ['boolean'],
            'usage_cap' => ['nullable', 'integer', 'min:1'],
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['integer', 'exists:products,id'],
        ]);

        $promotion->update([
            'name' => $validated['name'],
            'kind' => $validated['kind'],
            'banner_text' => $validated['banner_text'] ?? null,
            'discount_type' => $validated['discount_type'],
            'discount_value' => $validated['discount_type'] === 'percent' ? min(90, $validated['discount_value']) : $validated['discount_value'],
            'priority' => (int) ($validated['priority'] ?? 10),
            'starts_at' => $validated['starts_at'],
            'ends_at' => $validated['ends_at'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'usage_cap' => $validated['usage_cap'] ?? null,
        ]);

        $promotion->products()->sync($validated['product_ids']);

        return back()->with('success', 'Promosi diperbarui.');
    }

    public function destroyPromotion(Promotion $promotion): RedirectResponse
    {
        $promotion->delete();

        return back()->with('success', 'Promosi dihapus.');
    }

    public function coupons(): Response
    {
        return Inertia::render('admin/coupons/index', [
            'coupons' => Coupon::query()
                ->withCount(['redemptions' => fn ($q) => $q->whereIn('status', ['reserved', 'redeemed'])])
                ->latest('id')
                ->get(),
        ]);
    }

    public function storeCoupon(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:64', 'unique:coupons,code'],
            'description' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:percent,fixed'],
            'amount' => ['required', 'integer', 'min:1'],
            'min_spend' => ['required', 'integer', 'min:0'],
            'max_discount' => ['nullable', 'integer', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'per_user_limit' => ['required', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
            'is_active' => ['boolean'],
        ]);

        $coupon = Coupon::create([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        AuditLog::record($request->user()->id, 'coupon.created', Coupon::class, $coupon->id, null, $coupon->only(['code', 'type', 'amount']));

        return back()->with('success', "Kupon {$coupon->code} berhasil dibuat.");
    }

    public function updateCoupon(Request $request, Coupon $coupon): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:64', Rule::unique('coupons', 'code')->ignore($coupon->id)],
            'description' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:percent,fixed'],
            'amount' => ['required', 'integer', 'min:1'],
            'min_spend' => ['required', 'integer', 'min:0'],
            'max_discount' => ['nullable', 'integer', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'per_user_limit' => ['required', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
            'is_active' => ['boolean'],
        ]);

        $coupon->update([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Kupon diperbarui.');
    }

    public function destroyCoupon(Coupon $coupon): RedirectResponse
    {
        if ($coupon->redemptions()->exists()) {
            $coupon->update(['is_active' => false]);

            return back()->with('warning', 'Kupon sudah pernah digunakan sehingga dinonaktifkan.');
        }

        $coupon->delete();

        return back()->with('success', 'Kupon dihapus.');
    }
}
