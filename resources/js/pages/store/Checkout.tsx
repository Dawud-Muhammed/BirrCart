import { EmptyState, PageHeader } from "@/components/store/system";
import { Link, useForm } from "@inertiajs/react";
import { useEffect, useState } from "react";
import { OrderSummary } from "../../components/store/OrderSummary";
import { StoreLayout, useStore } from "../../components/store/StoreLayout";
import type { CartQuote, PaymentMethod, Zone } from "../../components/store/types";

interface CheckoutProps {
    cart: CartQuote;
    zones: Zone[];
    methods: PaymentMethod[];
    checkout_token: string;
    has_reward: boolean;
}
type QuoteState = { key: string; cart: CartQuote; error: string };
export default function Checkout({ cart, zones, methods, checkout_token, has_reward }: CheckoutProps) {
    const { t, money, user, lang, validationText } = useStore();
    const form = useForm({
        checkout_token,
        name: user?.name ?? "",
        email: user?.email ?? "",
        phone: "",
        address: "",
        zone_id: "",
        service_brief: "",
        method: methods[0]?.id ?? "",
        reward_code: "",
        quoted_total_minor: cart.total_minor,
    });
    const { data, setData, errors } = form;
    const key = JSON.stringify([data.zone_id, data.reward_code.trim(), lang]);
    const [quote, setQuote] = useState<QuoteState>({
        key: JSON.stringify(["", "", lang]),
        cart,
        error: "",
    });
    const [retry, setRetry] = useState(0);
    const outside = data.zone_id === "outside";
    useEffect(() => {
        if (outside) return;
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const cookie =
                    document.cookie
                        .split("; ")
                        .find((v) => v.startsWith("XSRF-TOKEN="))
                        ?.slice("XSRF-TOKEN=".length) ?? "";
                const res = await fetch("/checkout/quote", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                        "X-XSRF-TOKEN": decodeURIComponent(cookie),
                    },
                    credentials: "same-origin",
                    signal: controller.signal,
                    body: JSON.stringify({
                        zone_id: data.zone_id || null,
                        reward_code: data.reward_code.trim() || null,
                    }),
                });
                if (!res.ok) {
                    if (res.status === 422) {
                        const body = (await res.json()) as {
                            errors?: Record<string, string[]>;
                        };
                        throw new Error(
                            Object.values(body.errors ?? {})
                                .flat()
                                .join(" ") || "quote",
                        );
                    }
                    throw new Error("quote");
                }
                const result = (await res.json()) as CartQuote;
                if (!controller.signal.aborted) setQuote({ key, cart: result, error: "" });
            } catch (e) {
                if (!controller.signal.aborted)
                    setQuote((previous) => ({
                        ...previous,
                        key,
                        error:
                            e instanceof Error && e.message !== "quote" && !(e instanceof TypeError)
                                ? e.message
                                : "quote",
                    }));
            }
        }, 180);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [key, data.zone_id, data.reward_code, outside, retry]);
    const waiting = quote.key !== key,
        deliveryPending =
            cart.requires_delivery && (!data.zone_id || outside || waiting || Boolean(quote.error));
    const noPaymentDue =
        !deliveryPending && !waiting && !outside && !quote.error && quote.cart.total_minor === 0;
    const unavailable = methods.length === 0 && cart.subtotal_minor > 0 && !has_reward;
    const unavailableMessage = t(
        "No payment method is currently available. Your items are still in your cart.",
        "ለጊዜው የክፍያ ዘዴ የለም። የመረጧቸው ዕቃዎች በጋሪዎ ውስጥ ናቸው።",
    );
    const canOrder =
        cart.items.length > 0 &&
        !waiting &&
        !deliveryPending &&
        !outside &&
        !quote.error &&
        !quote.cart.issues.length &&
        (noPaymentDue || Boolean(data.method)) &&
        !form.processing;
    const issue = (name: keyof typeof data) =>
        errors[name] && (
            <span className="bc-error" id={"checkout-issue-" + name} role="alert">
                {validationText(errors[name] ?? "")}
            </span>
        );
    const fields = new Set([
        "name",
        "email",
        "phone",
        "address",
        "zone_id",
        "service_brief",
        "method",
        "reward_code",
    ]);
    return (
        <StoreLayout title={t("Checkout", "ክፍያ")} privatePage>
            <div className="bc-wrap bc-page bc-purchase">
                <nav className="bc-crumb" aria-label={t("Breadcrumb", "የአሰሳ መንገድ")}>
                    <Link href="/cart">{t("Your cart", "የእርስዎ ጋሪ")}</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">{t("Checkout", "ክፍያ")}</span>
                </nav>
                <PageHeader title={t("Checkout", "ክፍያ")} />
                {!cart.items.length ? (
                    <EmptyState>
                        <p>
                            {t(
                                "Add an item to your cart to check out.",
                                "ወደ ክፍያ ለመሄድ በጋሪዎ ዕቃ ይጨምሩ።",
                            )}
                        </p>
                        <Link className="bc-button" href="/shop">
                            {t("Shop", "ሱቅ")}
                        </Link>
                    </EmptyState>
                ) : unavailable ? (
                    <EmptyState action={<Link className="bc-button" href="/cart">{t("Return to cart", "ወደ ጋሪ ይመለሱ")}</Link>}>
                        {unavailableMessage}
                    </EmptyState>
                ) : (
                    <form
                        className="bc-order-layout"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!canOrder) return;
                            form.transform((v) => ({
                                ...v,
                                method: noPaymentDue ? "reward" : v.method,
                                reward_code: v.reward_code.trim(),
                                quoted_total_minor: quote.cart.total_minor,
                            }));
                            form.post("/checkout", { preserveScroll: true });
                        }}
                    >
                        <div className="bc-stack bc-checkout-details">
                                {!noPaymentDue && !methods.length && (
                                    <p className="bc-notice">
                                        {unavailableMessage}
                                    </p>
                                )}
                            <section className="bc-panel bc-form">
                                <h2>{t("Contact details", "የመገናኛ መረጃ")}</h2>
                                {!user && (
                                    <p className="bc-small">
                                        {t("Check out as a guest or", "በእንግድነት ይዘዙ ወይም")}{" "}
                                        <Link className="bc-text-link" href="/login">
                                            {t("sign in", "ይግቡ")}
                                        </Link>
                                        .
                                    </p>
                                )}
                                <div className="bc-form-grid">
                                    <label className="bc-field">
                                        {t("Full name", "ሙሉ ስም")}
                                        <input
                                            autoComplete="name"
                                            required
                                            maxLength={120}
                                            aria-invalid={!!errors.name}
                                            aria-describedby={
                                                errors.name ? "checkout-issue-name" : undefined
                                            }
                                            value={data.name}
                                            onChange={(e) => setData("name", e.target.value)}
                                        />
                                        {issue("name")}
                                    </label>
                                    <label className="bc-field">
                                        {t("Email address", "ኢሜይል")}
                                        <input
                                            type="email"
                                            autoComplete="email"
                                            required
                                            maxLength={200}
                                            aria-invalid={!!errors.email}
                                            aria-describedby={
                                                errors.email ? "checkout-issue-email" : undefined
                                            }
                                            value={data.email}
                                            onChange={(e) => setData("email", e.target.value)}
                                        />
                                        {issue("email")}
                                    </label>
                                </div>
                            </section>
                            {cart.requires_delivery && (
                                <section className="bc-panel bc-form">
                                    <h2>{t("Physical delivery", "የዕቃ ማድረስ")}</h2>
                                    <div className="bc-form-grid">
                                        <label className="bc-field">
                                            {t("Delivery area", "የማድረሻ አካባቢ")}
                                            <select
                                                required
                                                aria-invalid={!!errors.zone_id}
                                                aria-describedby={
                                                    errors.zone_id
                                                        ? "checkout-issue-zone_id"
                                                        : undefined
                                                }
                                                value={data.zone_id}
                                                onChange={(e) => setData("zone_id", e.target.value)}
                                            >
                                                <option value="">
                                                    {t("Select an area", "አካባቢ ይምረጡ")}
                                                </option>
                                                {zones.map((z) => (
                                                    <option key={z.id} value={z.id}>
                                                        {t(z.name, z.name_am)} ·{" "}
                                                        {money(z.fee_minor)}
                                                    </option>
                                                ))}
                                                <option value="outside">
                                                    {t("My area is not listed", "አካባቢዬ አልተዘረዘረም")}
                                                </option>
                                            </select>
                                            {issue("zone_id")}
                                        </label>
                                        <label className="bc-field">
                                            {t("Delivery phone", "የማድረሻ ስልክ")}
                                            <input
                                                type="tel"
                                                autoComplete="tel"
                                                required
                                                maxLength={24}
                                                aria-invalid={!!errors.phone}
                                                aria-describedby={
                                                    errors.phone
                                                        ? "checkout-issue-phone"
                                                        : undefined
                                                }
                                                value={data.phone}
                                                onChange={(e) => setData("phone", e.target.value)}
                                            />
                                            {issue("phone")}
                                        </label>
                                    </div>
                                    {outside && (
                                        <p className="bc-error" role="alert">
                                            {t(
                                                "This address is outside our delivery area. Choose an address in a listed area before payment.",
                                                "ይህ አድራሻ ከማድረሻ ክልላችን ውጭ ነው። ከክፍያ በፊት ከተዘረዘሩት አካባቢዎች አንድ አድራሻ ይምረጡ።",
                                            )}
                                        </p>
                                    )}
                                    <label className="bc-field">
                                        {t("Delivery address and landmark", "የማድረሻ አድራሻና ምልክት")}
                                        <textarea
                                            autoComplete="street-address"
                                            rows={3}
                                            required
                                            maxLength={800}
                                            aria-invalid={!!errors.address}
                                            aria-describedby={
                                                errors.address
                                                    ? "checkout-issue-address"
                                                    : undefined
                                            }
                                            value={data.address}
                                            onChange={(e) => setData("address", e.target.value)}
                                        />
                                        {issue("address")}
                                    </label>
                                </section>
                            )}
                            {cart.requires_service && (
                                <section className="bc-panel bc-form">
                                    <h2>{t("Your project", "የአገልግሎት መግለጫ")}</h2>
                                    <label className="bc-field">
                                        {t(
                                            "What would you like us to make?",
                                            "ፕሮጀክትዎንና የሚጠብቁትን ውጤት ይግለጹ",
                                        )}
                                        <textarea
                                            rows={4}
                                            maxLength={3000}
                                            required
                                            aria-invalid={!!errors.service_brief}
                                            aria-describedby={
                                                errors.service_brief
                                                    ? "checkout-issue-service_brief"
                                                    : undefined
                                            }
                                            value={data.service_brief}
                                            onChange={(e) =>
                                                setData("service_brief", e.target.value)
                                            }
                                        />
                                        {issue("service_brief")}
                                    </label>
                                </section>
                            )}
                            {(noPaymentDue || methods.length > 0 || errors.method) && <section className="bc-panel">
                                <h2 id="payment-method-heading">
                                    {t("Payment method", "የክፍያ ዘዴ")}
                                </h2>
                                {noPaymentDue ? (
                                    <p className="bc-notice">
                                        {t(
                                            "No payment is due.",
                                            "ክፍያ አያስፈልግም።",
                                        )}
                                    </p>
                                ) : (
                                    <fieldset
                                        aria-labelledby="payment-method-heading"
                                        aria-describedby={
                                            errors.method ? "checkout-issue-method" : undefined
                                        }
                                    >
                                        {methods.map((m) => (
                                            <label key={m.id} className="bc-method">
                                                <input
                                                    type="radio"
                                                    name="method"
                                                    value={m.id}
                                                    checked={data.method === m.id}
                                                    onChange={() => setData("method", m.id)}
                                                />
                                                <span>
                                                    <b>{t(m.label, m.label_am)}</b>
                                                    {m.id === "manual" && m.instructions && <small>{m.instructions}</small>}
                                                    {m.id === "manual" && <small>{t("Send your transfer reference after placing the order. The store will check your payment.", "ከዘዙ በኋላ የዝውውር ቁጥርዎን ይላኩ። ሱቁ ክፍያዎን ያረጋግጣል።")}</small>}
                                                </span>
                                            </label>
                                        ))}
                                    </fieldset>
                                )}
                                {issue("method")}
                            </section>}
                        </div>
                        <div className="bc-stack">
                            <OrderSummary values={quote.cart} deliveryPending={deliveryPending}>
                                <details className="bc-contents">
                                    <summary>
                                        {t("Items in this order", "በዚህ ትዕዛዝ ውስጥ ያሉ ምርቶች")}
                                    </summary>
                                    <ul>
                                        {cart.items.map((item) => (
                                            <li key={item.product_id}>
                                                <span>{t(item.name, item.name_am)}</span>
                                                <span>× {item.quantity}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </details>
                                {has_reward && <label className="bc-field">
                                    {t("Reward code (optional)", "የሽልማት ኮድ (አማራጭ)")}
                                    <input
                                        spellCheck={false}
                                        autoComplete="off"
                                        maxLength={80}
                                        aria-invalid={!!errors.reward_code}
                                        aria-describedby={
                                            errors.reward_code
                                                ? "checkout-issue-reward_code"
                                                : undefined
                                        }
                                        value={data.reward_code}
                                        onChange={(e) => setData("reward_code", e.target.value)}
                                    />
                                    {issue("reward_code")}
                                </label>}
                                <div aria-live="polite">
                                    {waiting && !outside && (
                                        <p className="bc-small">
                                            {t("Updating total…", "ድምሩ በመታደስ ላይ…")}
                                        </p>
                                    )}
                                    {!outside && !waiting && quote.error && (
                                        <p className="bc-error">
                                            {quote.error === "quote"
                                                ? t(
                                                      "The total could not be confirmed.",
                                                      "ድምሩ አልተረጋገጠም።",
                                                  )
                                                : quote.error}{" "}
                                            <button
                                                className="bc-text-link"
                                                type="button"
                                                onClick={() => setRetry((v) => v + 1)}
                                            >
                                                {t("Try again", "ድጋሚ ይሞክሩ")}
                                            </button>
                                        </p>
                                    )}
                                    {quote.cart.issues.map((s) => (
                                        <p key={s} className="bc-error">
                                            {s}
                                        </p>
                                    ))}
                                    {Object.entries(errors)
                                        .filter(([k]) => !fields.has(k))
                                        .map(([k, v]) => (
                                            <p key={k} className="bc-error">
                                                {validationText(v)}
                                            </p>
                                        ))}
                                </div>
                                <button type="submit" className="bc-button" disabled={!canOrder}>
                                    {form.processing
                                        ? t("Placing order…", "ትዕዛዝ በመመዝገብ ላይ…")
                                        : t("Place order", "ትዕዛዝ ይላኩ")}
                                </button>
                            </OrderSummary>
                        </div>
                    </form>
                )}
            </div>
        </StoreLayout>
    );
}
