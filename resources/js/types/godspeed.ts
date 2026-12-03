export interface UserSummary {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    role: 'customer' | 'admin';
    status: string;
}

export interface CategorySummary {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    product_count?: number;
}

export interface CollectionSummary {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    banner_image?: string | null;
}

export interface ProductCardData {
    id: number;
    name: string;
    slug: string;
    category: { id: number; name: string; slug: string } | null;
    base_price: number;
    final_price: number;
    has_promo: boolean;
    promotion_name: string | null;
    promotion_kind: string | null;
    promotion_ends_at: string | null;
    label: string | null;
    is_new: boolean;
    is_featured: boolean;
    primary_image: {
        url: string;
        alt: string;
        credit?: string | null;
    };
    hover_image: {
        url: string;
        alt: string;
    } | null;
    colors: { name: string; hex: string }[];
    sizes: string[];
    total_available_stock: number;
    in_stock: boolean;
    is_wishlisted: boolean;
}

export interface ProductVariantData {
    id: number;
    sku: string;
    size: string;
    color: string;
    color_hex: string;
    original_price: number;
    final_price: number;
    has_promo: boolean;
    available_stock: number;
    weight_grams: number;
}

export interface ProductDetailData extends ProductCardData {
    description: string;
    material: string | null;
    care_text: string | null;
    size_guide: string | null;
    seo_title: string | null;
    seo_description: string | null;
    collections: CollectionSummary[];
    images: {
        id: number;
        url: string;
        alt: string;
        is_primary: boolean;
        source_type: string;
        source_credit: string | null;
    }[];
    variants: ProductVariantData[];
}

export interface CartItemData {
    id: number;
    product_id: number;
    product_slug: string;
    product_name: string;
    category_name: string | null;
    variant_id: number;
    sku: string;
    size: string;
    color: string;
    color_hex: string | null;
    image_url: string;
    image_alt: string;
    unit_price: number;
    unit_discount: number;
    final_unit_price: number;
    has_promo: boolean;
    promotion_name: string | null;
    quantity: number;
    available_stock: number;
    line_total: number;
}

export interface CartPayload {
    items: CartItemData[];
    item_count: number;
    subtotal: number;
    promo_discount: number;
    coupon_discount: number;
    shipping_cost: number;
    grand_total: number;
    coupon_code?: string | null;
    coupon_error?: string | null;
    warnings: string[];
}

export interface AddressData {
    id: number;
    label: string;
    recipient_name: string;
    phone: string;
    province: string;
    city: string;
    district: string;
    postal_code: string;
    detail: string;
    is_default: boolean;
}

export interface ShippingRateData {
    id: number;
    shipping_zone_id: number;
    name: string;
    amount: number;
    estimated_days_min: number;
    estimated_days_max: number;
    is_active: boolean;
}

export interface ShippingZoneData {
    id: number;
    name: string;
    regions_json: string[];
    is_active: boolean;
    rates: ShippingRateData[];
}

export interface OrderItemData {
    id: number;
    product_name_snapshot: string;
    sku_snapshot: string;
    size_snapshot: string;
    color_snapshot: string;
    image_url_snapshot: string | null;
    unit_price: number;
    unit_discount: number;
    quantity: number;
    line_total: number;
}

export interface PaymentData {
    id: number;
    provider: string;
    invoice_number: string;
    request_id: string;
    payment_url: string | null;
    amount: number;
    status: string;
    channel: string | null;
    expired_at: string | null;
    paid_at: string | null;
    events?: {
        id: number;
        provider_event_key: string;
        status: string;
        validated: boolean;
        received_at: string;
        processed_at: string | null;
    }[];
}

export interface OrderData {
    id: number;
    order_number: string;
    user_id: number;
    user?: { id: number; name: string; email: string; phone?: string | null };
    shipping_method_snapshot: string;
    tracking_number: string | null;
    subtotal: number;
    promo_discount: number;
    coupon_discount: number;
    shipping_cost: number;
    tax_amount: number;
    grand_total: number;
    currency: string;
    discount_code: string | null;
    status: string;
    status_label: string;
    notes: string | null;
    payment_expires_at: string | null;
    placed_at: string;
    paid_at: string | null;
    items?: OrderItemData[];
    address?: AddressData;
    latest_payment?: PaymentData | null;
    payments?: PaymentData[];
}

export interface SharedProps {
    name: string;
    storeMode: string | null;
    dokuEnv: string | null;
    auth: {
        user: UserSummary | null;
    };
    nav: {
        categories: CategorySummary[];
        collections: CollectionSummary[];
        announcement: {
            title: string;
            cta_label: string | null;
            cta_url: string | null;
        } | null;
    };
    cart: CartPayload | null;
    wishlistIds: number[];
    flash: {
        success: string | null;
        error: string | null;
        warning: string | null;
        notices: string[];
    };
    [key: string]: unknown;
}
