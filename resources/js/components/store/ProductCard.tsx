import { Link, useForm } from '@inertiajs/react';
import {
    BriefcaseBusiness,
    Download,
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
            <Icon size={14} />
            {name}
        </span>
    );
}
export function ProductImage({
    product,
    priority = false,
    decorative = false,
    sizes,
}: {
    product: Pick<Product, 'image' | 'name' | 'name_am'>;
    priority?: boolean;
    decorative?: boolean;
    sizes?: string;
}) {
    const { t } = useStore();
    if (!product.image)
        return (
            <div className="bc-no-image" aria-hidden={decorative || undefined}>
                <Package aria-hidden="true" />
            </div>
        );
    const hero = product.image === '/images/store/studio-desk-pack.webp';
    const sample =
        /^\/images\/store\/(studio-desk-pack|studio-notebook|brand-studio|weekly-planner|application-log|study-plan|content-calendar|client-brief|stock-worksheet)\.webp$/.test(
            product.image,
        );
    const thumb = product.image.replace(/\.webp$/, '-thumb.webp');
    const originalWidth = hero
        ? 1440
        : ['studio-notebook', 'brand-studio'].some((s) =>
                product.image?.endsWith('/' + s + '.webp'),
            )
          ? 900
          : 800;
    const sourceSet = sample
        ? [
              thumb + ' 420w',
              ...(hero
                  ? ['/images/store/studio-desk-pack-small.webp 840w']
                  : []),
              product.image + ' ' + originalWidth + 'w',
          ].join(', ')
        : undefined;
    return (
        <img
            src={sample && !priority ? thumb : product.image}
            srcSet={sourceSet}
            sizes={sizes ?? (
                sample
                    ? priority
                        ? '(max-width: 650px) 100vw, 55vw'
                        : '(max-width: 840px) 46vw, 31vw'
                    : undefined
            )}
            alt={decorative ? '' : t(product.name, product.name_am)}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            width={sample ? originalWidth : 800}
            height={hero ? 960 : sample ? originalWidth * 0.75 : 600}
        />
    );
}
export function ProductPrice({ product }: { product: Product }) {
    return (
        <span className="bc-price">
            <Price minor={product.selling_minor} />{' '}
            {product.price_minor > product.selling_minor && (
                <del><Price minor={product.price_minor} /></del>
            )}
        </span>
    );
}
export function ProductCard({ product }: { product: Product }) {
    const { t } = useStore();
    return (
        <article className="bc-product-card">
            <Link href={'/products/' + product.slug}>
                <div className="bc-product-art">
                    <ProductImage product={product} decorative />
                </div>
                <div className="bc-card-body">
                    <Kind kind={product.kind} />
                    <h3>{t(product.name, product.name_am)}</h3>
                    <ProductPrice product={product} />
                </div>
            </Link>
        </article>
    );
}
export function AddToCart({ product }: { product: Product }) {
    const { t } = useStore();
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
                        {t('Added to cart. View cart', 'ወደ ጋሪ ተጨምሯል። ጋሪዎን ይመልከቱ')}
                    </Link>
                )}
                {Object.values(form.errors).map((s) => (
                    <p className="bc-error" key={s}>
                        {s}
                    </p>
                ))}
            </div>
        </form>
    );
}
export function EarnLink() {
    const { t } = useStore();
    return (
        <Link className="bc-earn" href="/affiliate-program">
            {t('Earn with ብር Cart', 'ከብር Cart ጋር ይሥሩ')}
        </Link>
    );
}
