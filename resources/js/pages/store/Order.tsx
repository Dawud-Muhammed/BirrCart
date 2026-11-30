import {
    EventLabel,
    PageHeader,
    StatusPill,
    Timeline,
    formatAddis,
} from "@/components/store/system";
import { Link, router, useForm } from "@inertiajs/react";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { OrderSummary } from "../../components/store/OrderSummary";
import { StoreLayout, useStore } from "../../components/store/StoreLayout";

interface Receipt {
    reference: string;
    name: string;
    status: string;
    payment_status: string;
    method: string;
    mode: string;
    subtotal_minor: number;
    discount_minor: number;
    delivery_minor: number;
    total_minor: number;
    created_at: string;
}
interface OrderProps {
    order: Receipt;
    items: {
        name: string;
        name_am?: string;
        quantity: number;
        total_minor: number;
    }[];
    shipment: { status: string; reason?: string } | null;
    services: { name: string; status: string }[];
    downloads: { name: string; url: string }[];
    history: { event: string; created_at: string }[];
    can_pay: boolean;
    payment_url: string | null;
    instructions: string | null;
    guest_access_url: string | null;
}
export default function Order({
    order,
    items,
    shipment,
    services,
    downloads,
    history,
    can_pay,
    payment_url,
    instructions,
    guest_access_url,
}: OrderProps) {
    const { t, money, lang, validationText } = useStore();
    const evidence = useForm({ evidence: "" }),
        pay = useForm({});
    const [saved, setSaved] = useState(false);
    const pending = order.status === "pending_payment";
    useEffect(() => {
        if (!pending && order.status !== "processing") return;
        const id = window.setInterval(
            () => {
                if (document.visibilityState === "visible")
                    router.reload({
                        only: [
                            "order",
                            "shipment",
                            "services",
                            "downloads",
                            "history",
                            "can_pay",
                            "payment_url",
                            "instructions",
                        ],
                    });
            },
            pending ? 6500 : 20000,
        );
        return () => window.clearInterval(id);
    }, [pending, order.status]);
    const prefix = "/orders/" + encodeURIComponent(order.reference);
    return (
        <StoreLayout title={t("Order receipt", "የትዕዛዝ ደረሰኝ")} privatePage>
            <div className="bc-wrap bc-page bc-purchase">
                <PageHeader
                    title={t("Order receipt", "የትዕዛዝ ደረሰኝ")}
                    action={<StatusPill value={order.status} />}
                />
                <div className="bc-receipt-meta">
                    <strong>{order.reference}</strong>
                    <span>
                        <time dateTime={order.created_at}>
                            {formatAddis(order.created_at, lang)}
                        </time>{" "}
                        {t("Addis Ababa time", "በአዲስ አበባ ሰዓት")}
                    </span>
                </div>
                <div className="bc-order-layout">
                    <div className="bc-stack">
                        <section className="bc-panel bc-stack">
                            <div>
                                <h2>{t("Payment", "ክፍያ")}</h2>
                                <div className="bc-payment-row">
                                    <strong className="bc-receipt-amount">
                                        {money(order.total_minor)}
                                    </strong>
                                    <span aria-live="polite">
                                        <StatusPill
                                            value={
                                                order.payment_status === "failed"
                                                    ? "payment_failed"
                                                    : order.payment_status
                                            }
                                        />
                                    </span>
                                </div>
                            </div>
                            {pending && (
                                <>
                                    {!can_pay && <p className="bc-notice">
                                        {t("Payment is unavailable for this order. Keep your order number if you contact the store.", "ለዚህ ትዕዛዝ ክፍያ ለጊዜው አይቻልም። ሱቁን ሲያነጋግሩ የትዕዛዝ ቁጥርዎን ይያዙ።")}
                                    </p>}
                                    {instructions && <p>{instructions}</p>}
                                    {can_pay && order.method === "sandbox" && order.mode === "demo" && (
                                        <button
                                            className="bc-button"
                                            disabled={pay.processing}
                                            onClick={() =>
                                                pay.post(prefix + "/sandbox-pay", {
                                                    preserveScroll: true,
                                                })
                                            }
                                        >
                                            {t("Simulate successful payment", "የተሳካ ክፍያ ይሞክሩ")}
                                        </button>
                                    )}
                                    {can_pay && order.method === "chapa" &&
                                        (payment_url ? (
                                            <a className="bc-button" href={payment_url}>
                                                {t("Continue to payment", "ወደ ክፍያ ይቀጥሉ")}
                                            </a>
                                        ) : (
                                            <button
                                                className="bc-button"
                                                disabled={pay.processing}
                                                onClick={() => pay.post(prefix + "/pay")}
                                            >
                                                {t("Open secure payment", "የክፍያ ገጽ ይክፈቱ")}
                                            </button>
                                        ))}
                                    {can_pay && order.method === "manual" && (
                                        <form
                                            className="bc-form"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                evidence.post(prefix + "/evidence", {
                                                    preserveScroll: true,
                                                    onSuccess: () => setSaved(true),
                                                });
                                            }}
                                        >
                                            <label className="bc-field">
                                                {t(
                                                    "Transfer reference for review",
                                                    "ለግምገማ የዝውውር መለያ",
                                                )}
                                                <input
                                                    aria-invalid={!!evidence.errors.evidence}
                                                    aria-describedby={evidence.errors.evidence ? "reference-error" : undefined}
                                                    minLength={3}
                                                    maxLength={300}
                                                    required
                                                    value={evidence.data.evidence}
                                                    onChange={(e) => {
                                                        setSaved(false);
                                                        evidence.setData(
                                                            "evidence",
                                                            e.target.value,
                                                        );
                                                    }}
                                                />
                                            </label>
                                            <button
                                                className="bc-button"
                                                disabled={evidence.processing}
                                            >
                                                {t("Submit for review", "ለግምገማ ላክ")}
                                            </button>
                                            {saved && (
                                                <p role="status">
                                                    {t(
                                                        "Reference saved. Owner review is pending.",
                                                        "መለያው ተመዝግቧል። የባለቤቱ ማረጋገጫ ይጠበቃል።",
                                                    )}
                                                </p>
                                            )}
                                            {Object.entries(evidence.errors).map(([key, v]) => (
                                                <p key={key} id={key === "evidence" ? "reference-error" : undefined} role="alert" className="bc-error">
                                                    {validationText(v)}
                                                </p>
                                            ))}
                                        </form>
                                    )}
                                </>
                            )}
                            {Object.values(pay.errors)
                                .filter((v): v is string => typeof v === "string")
                                .map((v) => (
                                    <p key={v} role="alert" className="bc-error">
                                        {validationText(v)}
                                    </p>
                                ))}
                        </section>
                        {downloads.length > 0 && (
                            <section className="bc-panel bc-stack">
                                <h2>{t("Your downloads", "የእርስዎ ፋይሎች")}</h2>
                                {downloads.map((d) => (
                                    <a className="bc-button" key={d.url} href={d.url}>
                                        <Download aria-hidden="true" />
                                        {d.name}
                                    </a>
                                ))}
                                <p className="bc-small">
                                    {t(
                                        "Refresh this receipt to renew an expired download link.",
                                        "የማውረጃ አገናኝ ጊዜው ካለፈ ይህን ደረሰኝ ያድሱ።",
                                    )}
                                </p>
                            </section>
                        )}
                        {shipment && (
                            <section className="bc-panel">
                                <h2>{t("Delivery progress", "የማድረስ ሂደት")}</h2>
                                <StatusPill value={shipment.status} />
                                {shipment.reason && <p>{shipment.reason}</p>}
                            </section>
                        )}
                        {services.length > 0 && (
                            <section className="bc-panel">
                                <h2>{t("Service work", "የአገልግሎት ሥራ")}</h2>
                                {services.map((s) => (
                                    <div className="bc-amount-line" key={s.name}>
                                        <b>{s.name}</b>
                                        <StatusPill value={s.status} />
                                    </div>
                                ))}
                            </section>
                        )}
                        <section className="bc-panel">
                            <h2>{t("Order history", "የትዕዛዝ ታሪክ")}</h2>
                            <Timeline>
                                {history.map((h, i) => (
                                    <li key={i}>
                                        <b>
                                            <EventLabel value={h.event} />
                                        </b>
                                        <div className="bc-small">
                                            <time dateTime={h.created_at}>
                                                {formatAddis(h.created_at, lang)}
                                            </time>
                                        </div>
                                    </li>
                                ))}
                            </Timeline>
                        </section>
                    </div>
                    <div className="bc-stack">
                        <OrderSummary values={order} />
                        <section className="bc-panel">
                            <h2>{t("Items ordered", "የታዘዙ ምርቶች")}</h2>
                            {items.map((p, i) => (
                                <div className="bc-amount-line" key={i}>
                                    <span>
                                        {p.quantity} × {t(p.name, p.name_am)}
                                    </span>
                                    <b>{money(p.total_minor)}</b>
                                </div>
                            ))}
                        </section>
                        {guest_access_url && (
                            <section className="bc-panel">
                                <h2>{t("Guest access", "የእንግዳ መዳረሻ")}</h2>
                                <p className="bc-small">
                                    {t(
                                        "Save this private link to return to your receipt for seven days. Anyone with the link can view your order.",
                                        "በሰባት ቀናት ውስጥ ወደ ደረሰኝዎ ለመመለስ ይህን የግል አገናኝ ያስቀምጡ። አገናኙን ያገኘ ሰው ትዕዛዝዎን ማየት ይችላል።",
                                    )}
                                </p>
                                <a className="bc-text-link" href={guest_access_url}>
                                    {t("Private receipt link", "የግል ደረሰኝ አገናኝ")}
                                </a>
                            </section>
                        )}
                        <Link className="bc-text-link" href="/support">
                            {t("Order support", "የትዕዛዝ ድጋፍ")}
                        </Link>
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}
