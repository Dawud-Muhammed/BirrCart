import { Link, useForm } from '@inertiajs/react';
import {
    BriefcaseBusiness,
    Download,
    CalendarDays,
    Clapperboard,
    LayoutPanelTop,
    MonitorCheck,
    NotebookPen,
    Palette,
    PenLine,
    Presentation,
    Share2,
    Layers3,
    Package,
    ShoppingBag,
} from 'lucide-react';
import { useState } from 'react';
import { useStore } from './StoreLayout';
import { Price } from './system';
import type { Product } from './types';

export function Kind({ kind }: { kind: Product['kind'] }) {
    const { t } = useStore();
    const types = {
        physical: [Package, t('Physical', 'ዕቃ')],
        digital: [Download, t('Digital', 'ዲጂታል')],
        service: [BriefcaseBusiness, t('Service', 'አገልግሎት')],
        bundle: [Layers3, t('Bundle', 'ጥቅል')],
    } as const;
    const [Icon, name] = types[kind];
    return (
        <span className="bc-kind">
            <Icon aria-hidden="true" />
            {name}
        </span>
    );
}
const kindIcons = {
    physical: Package,
    digital: Download,
    service: BriefcaseBusiness,
    bundle: Layers3,
};
const categoryIcons = {
    Branding: Palette,
    Design: LayoutPanelTop,
    Stationery: NotebookPen,
    'Social Media': Share2,
    'Video Editing': Clapperboard,
    'Content Creation': PenLine,
    'Website Design': MonitorCheck,
    'Catalogue Design': Presentation,
    'Digital Marketing': CalendarDays,
} as const;

export function ProductImage({
    product,
    priority = false,
    decorative = false,
    sizes,
}: {
    product: Pick<Product, 'kind' | 'image' | 'name' | 'name_am'> & {
        category?: string;
    };
    priority?: boolean;
    decorative?: boolean;
    sizes?: string;
}) {
    const { t } = useStore();
    const [failed, setFailed] = useState<string>();
    const [useOriginal, setUseOriginal] = useState<string>();
    const image = product.image;
    if (!image || image === failed) {
        const category = product.category as
            | keyof typeof categoryIcons
            | undefined;
        const Icon =
            (category && Object.hasOwn(categoryIcons, category)
                ? categoryIcons[category]
                : null) ??
            kindIcons[product.kind] ??
            Package;
        return (
            <div
                className="bc-no-image"
                data-kind={product.kind}
                aria-hidden="true"
            >
                <Icon aria-hidden="true" />
            </div>
        );
    }
    const responsive =
        image !== useOriginal &&
        /^\/images\/catalog\/[a-z0-9-]+\.webp$/.test(image);
    const thumb = image.replace(/\.webp$/, '-thumb.webp');
    return (
        <img
            src={image}
            srcSet={
                responsive ? thumb + ' 360w, ' + image + ' 960w' : undefined
            }
            sizes={
                responsive
                    ? (sizes ??
                      (priority
                          ? '(min-width: 48rem) 50vw, 100vw'
                          : '(min-width: 70rem) 18vw, (min-width: 48rem) 25vw, 45vw'))
                    : undefined
            }
            alt={decorative ? '' : t(product.name, product.name_am)}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            width={960}
            height={720}
            onError={(event) => {
                if (
                    responsive &&
                    event.currentTarget.currentSrc.endsWith(thumb)
                )
                    setUseOriginal(image);
                else setFailed(image);
            }}
        />
    );
}
export function ProductPrice({ product }: { product: Product }) {
    return (
        <span className="bc-price">
            <Price minor={product.selling_minor} />{' '}
            {product.price_minor > product.selling_minor && (
                <del>
                    <Price minor={product.price_minor} />
                </del>
            )}
        </span>
    );
}
export function ProductCard({
    product,
    wide = false,
}: {
    product: Product;
    wide?: boolean;
}) {
    const { t } = useStore();
    const saved = product.price_minor - product.selling_minor;
    const percent =
        product.price_minor > 0
            ? Math.floor((saved * 100) / product.price_minor)
            : 0;
    return (
        <article
            className={
                wide ? 'bc-product-card bc-product-lead' : 'bc-product-card'
            }
        >
            <Link href={'/products/' + product.slug}>
                <div className="bc-cover">
                    <ProductImage
                        product={product}
                        decorative
                        sizes={
                            wide ? '(min-width: 52rem) 50vw, 45vw' : undefined
                        }
                    />
                    {saved > 0 && (
                        <span className="bc-offer-chip">
                            {percent > 0
                                ? t(percent + '% off', percent + '% ቅናሽ')
                                : t('On offer', 'በቅናሽ')}
                        </span>
                    )}
                </div>
                <div className="bc-cover-caption">
                    <h3>{t(product.name, product.name_am)}</h3>
                    <ProductPrice product={product} />
                    <div className="bc-cover-meta">
                        <Kind kind={product.kind} />
                    </div>
                </div>
            </Link>
        </article>
    );
}
export function AddToCart({ product }: { product: Product }) {
    const { t, validationText } = useStore();
    const form = useForm({ product_id: product.id, quantity: 1 });
    const [added, setAdded] = useState(false);
    const soldOut = product.kind === 'physical' && product.stock < 1;
    return (
        <form
            className="bc-add-form"
            onSubmit={(e) => {
                e.preventDefault();
                setAdded(false);
                form.post('/cart/items', {
                    preserveScroll: true,
                    onSuccess: () => setAdded(true),
                });
            }}
        >
            <button
                type="submit"
                className="bc-button"
                disabled={soldOut || form.processing}
            >
                <ShoppingBag size={18} />
                {soldOut
                    ? t('Out of stock', 'በክምችት የለም')
                    : form.processing
                      ? t('Adding…', 'በመጨመር ላይ…')
                      : t('Add to cart', 'ወደ ጋሪ ጨምር')}
            </button>
            <div aria-live="polite">
                {added && (
                    <Link className="bc-text-link" href="/cart">
                        {t(
                            'Added to cart. View cart',
                            'ወደ ጋሪ ተጨምሯል። ጋሪዎን ይመልከቱ',
                        )}
                    </Link>
                )}
                {Object.entries(form.errors).map(([field, message]) => (
                    <p className="bc-error" key={field}>
                        {validationText(message)}
                    </p>
                ))}
            </div>
        </form>
    );
}
export function EarnLink() {
    const { t, affiliateEnabled } = useStore();
    if (!affiliateEnabled) return null;
    return (
        <Link className="bc-earn" href="/affiliate-program">
            {t('Earn with BirrCart', 'ከBirrCart ጋር ይሥሩ')}
        </Link>
    );
}
