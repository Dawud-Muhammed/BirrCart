import { Link, router } from "@inertiajs/react";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, PageHeader, Price, QuantityStepper } from "@/components/store/system";
import { Kind, ProductImage } from "../../components/store/ProductCard";
import { OrderSummary } from "../../components/store/OrderSummary";
import { StoreLayout, useStore } from "../../components/store/StoreLayout";
import type { CartQuote } from "../../components/store/types";
export default function Cart({ cart }: { cart: CartQuote }) {
    const { t, money, validationText } = useStore();
    const [busy, setBusy] = useState(false),
        [errors, setErrors] = useState<string[]>([]);
    const change = (id: number, quantity: number | null) => {
        if (busy) return;
        setBusy(true);
        setErrors([]);
        const url = "/cart/items/" + id,
            opts = {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onError: (errors: Record<string, string>) =>
                    setErrors(Object.values(errors)),
            };
        if (quantity === null) router.delete(url, opts);
        else router.patch(url, { quantity }, opts);
    };
    return (
        <StoreLayout title={t("Your cart", "የእርስዎ ጋሪ")} privatePage>
            <div className="bc-wrap bc-page bc-purchase">
                <PageHeader title={t("Your cart", "የእርስዎ ጋሪ")} />
                {!cart.items.length ? (
                    <EmptyState>
                        <h2 className="bc-compact-title">{t("Your cart is empty", "ጋሪዎ ባዶ ነው")}</h2>
                        <Link href="/shop" className="bc-button">
                            {t("Explore the shop", "ሱቁን ይጎብኙ")}
                        </Link>
                    </EmptyState>
                ) : (
                    <div className="bc-order-layout">
                        <div className="bc-panel">
                            {cart.items.map((p) => (
                                <article className="bc-cart-item" key={p.product_id}>
                                    <Link className="bc-item-image" href={"/products/" + p.slug}>
                                        <ProductImage product={p} />
                                    </Link>
                                    <div>
                                        <Kind kind={p.kind} />
                                        <h2>
                                            <Link href={"/products/" + p.slug}>
                                                {t(p.name, p.name_am)}
                                            </Link>
                                        </h2>
                                        <small>
                                            {money(p.unit_minor)} {t("each", "ለእያንዳንዱ")}
                                        </small>
                                        <QuantityStepper
                                            label={t(p.name, p.name_am)}
                                            value={p.quantity}
                                            min={1}
                                            max={99}
                                            disabled={busy}
                                            onChange={(quantity) => change(p.product_id, quantity)}
                                        />
                                        <button
                                            className="bc-remove"
                                            disabled={busy}
                                            onClick={() => change(p.product_id, null)}
                                        >
                                            <Trash2 aria-hidden="true" />
                                            {t("Remove", "አስወግድ")}
                                        </button>
                                    </div>
                                    <strong className="bc-cart-total">
                                        <Price minor={p.total_minor} />
                                    </strong>
                                </article>
                            ))}
                            <p className="bc-error" role="alert">
                                {errors.map(validationText).join(" ")}
                            </p>
                            {cart.issues.map((s) => (
                                <p className="bc-error" key={s}>
                                    {s}
                                </p>
                            ))}
                        </div>
                        <OrderSummary values={cart} deliveryPending={cart.requires_delivery}>
                            {!cart.issues.length && (
                                <Link href="/checkout" className="bc-button">
                                    {t("Continue to checkout", "ወደ ክፍያ ይቀጥሉ")}
                                </Link>
                            )}
                            <Link className="bc-text-link" href="/shop">
                                {t("Continue shopping", "ግዢዎን ይቀጥሉ")}
                            </Link>
                        </OrderSummary>
                    </div>
                )}
            </div>
        </StoreLayout>
    );
}
