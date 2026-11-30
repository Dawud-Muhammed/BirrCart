import { Link, router } from '@inertiajs/react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Kind, ProductImage } from '../../components/store/ProductCard';
import { OrderSummary } from '../../components/store/OrderSummary';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import type { CartQuote } from '../../components/store/types';
export default function Cart({ cart }: { cart: CartQuote }) {
    const { t, money } = useStore();
    const [busy, setBusy] = useState(false),
        [error, setError] = useState('');
    const change = (id: number, quantity: number | null) => {
        if (busy) return;
        setBusy(true);
        setError('');
        const url = '/cart/items/' + id,
            opts = {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onError: (errors: Record<string, string>) =>
                    setError(Object.values(errors).join(' ')),
            };
        if (quantity === null) router.delete(url, opts);
        else router.patch(url, { quantity }, opts);
    };
    return (
        <StoreLayout title={t('Your cart', 'የእርስዎ ጋሪ')} privatePage>
            <div className="bc-wrap bc-page">
                <h1 className="bc-page-title">{t('Your cart', 'የእርስዎ ጋሪ')}</h1>
                {!cart.items.length ? (
                    <div className="bc-empty">
                        <h2 className="bc-compact-title">
                            {t('Your cart is empty', 'ጋሪዎ ባዶ ነው')}
                        </h2>
                        <Link href="/shop" className="bc-button">
                            {t('Explore the shop', 'ሱቁን ይጎብኙ')}
                        </Link>
                    </div>
                ) : (
                    <div className="bc-order-layout">
                        <div className="bc-panel">
                            {cart.items.map((p) => (
                                <article
                                    className="bc-cart-item"
                                    key={p.product_id}
                                >
                                    <Link
                                        className="bc-item-image"
                                        href={'/products/' + p.slug}
                                    >
                                        <ProductImage product={p} />
                                    </Link>
                                    <div>
                                        <Kind kind={p.kind} />
                                        <h3>
                                            <Link href={'/products/' + p.slug}>
                                                {t(p.name, p.name_am)}
                                            </Link>
                                        </h3>
                                        <small>
                                            {money(p.unit_minor)}{' '}
                                            {t('each', 'ለእያንዳንዱ')}
                                        </small>
                                        <div className="bc-quantity">
                                            <button
                                                type="button"
                                                disabled={
                                                    busy || p.quantity <= 1
                                                }
                                                aria-label={
                                                    t(
                                                        'Decrease quantity of ',
                                                        'አሳንስ ',
                                                    ) + t(p.name, p.name_am)
                                                }
                                                onClick={() =>
                                                    change(
                                                        p.product_id,
                                                        p.quantity - 1,
                                                    )
                                                }
                                            >
                                                <Minus
                                                    size={16}
                                                    style={{ margin: 'auto' }}
                                                />
                                            </button>
                                            <span aria-live="polite">
                                                {p.quantity}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={
                                                    busy || p.quantity >= 99
                                                }
                                                aria-label={
                                                    t(
                                                        'Increase quantity of ',
                                                        'ጨምር ',
                                                    ) + t(p.name, p.name_am)
                                                }
                                                onClick={() =>
                                                    change(
                                                        p.product_id,
                                                        p.quantity + 1,
                                                    )
                                                }
                                            >
                                                <Plus
                                                    size={16}
                                                    style={{ margin: 'auto' }}
                                                />
                                            </button>
                                        </div>
                                        <button
                                            className="bc-remove"
                                            disabled={busy}
                                            onClick={() =>
                                                change(p.product_id, null)
                                            }
                                        >
                                            <Trash2 size={14} />
                                            {t('Remove', 'አስወግድ')}
                                        </button>
                                    </div>
                                    <strong className="bc-price">
                                        {money(p.total_minor)}
                                    </strong>
                                </article>
                            ))}
                            <p className="bc-error" role="alert">
                                {error}
                            </p>
                            {cart.issues.map((s) => (
                                <p className="bc-error" key={s}>
                                    {s}
                                </p>
                            ))}
                        </div>
                        <OrderSummary
                            values={cart}
                            deliveryPending={cart.requires_delivery}
                        >
                            {!cart.issues.length && (
                                <Link href="/checkout" className="bc-button">
                                    {t('Continue to checkout', 'ወደ ክፍያ ይቀጥሉ')}
                                </Link>
                            )}
                            <Link className="bc-text-link" href="/shop">
                                {t('Continue shopping', 'ግዢዎን ይቀጥሉ')}
                            </Link>
                        </OrderSummary>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
