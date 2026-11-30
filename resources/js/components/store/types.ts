export interface Product {
    id: number;
    slug: string;
    kind: 'physical' | 'digital' | 'service' | 'bundle';
    name: string;
    name_am?: string;
    description: string;
    description_am?: string;
    price_minor: number;
    selling_minor: number;
    stock: number;
    image?: string | null;
    category: string;
    details?: Record<string, string>;
    quantity?: number;
}
export interface HomeSection {
    slot: 'banner' | 'weekly_pack' | 'featured' | 'recommended' | 'review';
    title?: string;
    title_am?: string;
    body?: string;
    body_am?: string;
    product: Product | null;
}
export interface CartItem {
    product_id: number;
    slug: string;
    name: string;
    name_am?: string;
    kind: Product['kind'];
    image?: string | null;
    quantity: number;
    unit_minor: number;
    total_minor: number;
}
export interface CartQuote {
    items: CartItem[];
    subtotal_minor: number;
    discount_minor: number;
    delivery_minor: number;
    total_minor: number;
    requires_delivery: boolean;
    requires_service: boolean;
    issues: string[];
}
export interface Zone {
    id: number;
    name: string;
    name_am?: string;
    fee_minor: number;
}
export interface PaymentMethod {
    id: string;
    label: string;
    label_am?: string;
    instructions?: string;
}
