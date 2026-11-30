import { Link, router, useForm } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { OrderSummary } from '../../components/store/OrderSummary';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';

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
    payment_url: string | null;
    instructions: string | null;
    guest_access_url: string | null;
}
const labels: Record<string, [string, string]> = {
    pending_payment: ['Pending payment', 'ክፍያ በመጠበቅ ላይ'],
    pending: ['Pending', 'በመጠበቅ ላይ'],
    verified: ['Payment verified', 'ክፍያ ተረጋግጧል'],
    processing: ['Processing', 'በሂደት ላይ'],
    ready_for_delivery: ['Ready for delivery', 'ለማድረስ ዝግጁ'],
    ready: ['Ready for delivery', 'ለማድረስ ዝግጁ'],
    out_for_delivery: ['Out for delivery', 'ለማድረስ ወጥቷል'],
    delivered: ['Delivered', 'ደርሷል'],
    failed: ['Delivery attempt failed', 'ማድረስ አልተቻለም'],
    failed_attempt: ['Delivery attempt failed', 'ማድረስ አልተቻለም'],
    completed: ['Completed', 'ተጠናቋል'],
    cancelled: ['Cancelled', 'ተሰርዟል'],
    refunded: ['Refunded', 'ገንዘብ ተመልሷል'],
    rejected: ['Payment rejected', 'ክፍያ ውድቅ ተደርጓል'],
    in_progress: ['In progress', 'በሂደት ላይ'],
    order_created: ['Order placed', 'ትዕዛዝ ተመዝግቧል'],
    payment_verified: ['Payment verified', 'ክፍያ ተረጋግጧል'],
    awaiting_assignment: ['Awaiting delivery assignment', 'የማድረስ ምደባ በመጠበቅ ላይ'],
    service_in_progress: ['Service in progress', 'አገልግሎት ተጀምሯል'],
    service_processing: ['Service processing', 'አገልግሎት ተጀምሯል'],
    service_completed: ['Service completed', 'አገልግሎት ተጠናቋል'],
    payment_rejected: ['Payment rejected', 'ክፍያ ውድቅ ተደርጓል'],
};
export default function Order({
    order,
    items,
    shipment,
    services,
    downloads,
    history,
    payment_url,
    instructions,
    guest_access_url,
}: OrderProps) {
    const { t, money, lang } = useStore();
    const evidence = useForm({ evidence: '' }),
        pay = useForm({});
    const [saved, setSaved] = useState(false);
    const pending = order.status === 'pending_payment';
    const status = (v: string) =>
        labels[v] ? t(...labels[v]) : v.replaceAll('_', ' ');
    useEffect(() => {
        if (!pending && order.status !== 'processing') return;
        const id = window.setInterval(
            () => {
                if (document.visibilityState === 'visible')
                    router.reload({
                        only: [
                            'order',
                            'shipment',
                            'services',
                            'downloads',
                            'history',
                            'payment_url',
                            'instructions',
                        ],
                    });
            },
            pending ? 6500 : 20000,
        );
        return () => window.clearInterval(id);
    }, [pending, order.status]);
    const prefix = '/orders/' + encodeURIComponent(order.reference);
    function date(value: string) {
        const iso = value.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00');
        const timestamp = Date.parse(
            /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + 'Z',
        );
        return Number.isFinite(timestamp)
            ? new Intl.DateTimeFormat(
                  lang === 'am' ? 'am-ET-u-ca-gregory' : 'en-GB',
                  {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Africa/Addis_Ababa',
                  },
              ).format(timestamp)
            : value;
    }
    return (
        <StoreLayout title={t('Order receipt', 'የትዕዛዝ ደረሰኝ')} privatePage>
            <div className="bc-wrap bc-page">
                <div className="bc-order-head">
                    <div>
                        <p className="bc-kicker">
                            {t('Order receipt', 'የትዕዛዝ ደረሰኝ')}
                        </p>
                        <h1 className="bc-compact-title">{order.reference}</h1>
                        <p className="bc-small">
                            {date(order.created_at)} ·{' '}
                            {t('Addis Ababa time', 'በአዲስ አበባ ሰዓት')}
                        </p>
                    </div>
                    <span className="bc-pill">{status(order.status)}</span>
                </div>
                <div className="bc-order-layout">
                    <div className="bc-stack">
                        <section className="bc-panel bc-stack">
                            <div>
                                <h2>{t('Payment', 'ክፍያ')}</h2>
                                <strong aria-live="polite">
                                    {order.payment_status === 'failed'
                                        ? t('Payment failed', 'ክፍያው አልተሳካም')
                                        : status(order.payment_status)}
                                </strong>{' '}
                                · {money(order.total_minor)}
                            </div>
                            {pending && (
                                <>
                                    <p className="bc-small">
                                        {t(
                                            'This page checks for payment confirmation automatically.',
                                            'ይህ ገጽ የክፍያ ማረጋገጫን በራሱ ይፈትሻል።',
                                        )}
                                    </p>
                                    {instructions && <p>{instructions}</p>}
                                    {order.method === 'sandbox' &&
                                        order.mode === 'demo' && (
                                            <button
                                                className="bc-button"
                                                disabled={pay.processing}
                                                onClick={() =>
                                                    pay.post(
                                                        prefix + '/sandbox-pay',
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                {t(
                                                    'Simulate successful payment',
                                                    'የተሳካ ክፍያ ይሞክሩ',
                                                )}
                                            </button>
                                        )}
                                    {order.method === 'chapa' &&
                                        (payment_url ? (
                                            <a
                                                className="bc-button"
                                                href={payment_url}
                                            >
                                                {t(
                                                    'Continue to payment',
                                                    'ወደ ክፍያ ይቀጥሉ',
                                                )}
                                            </a>
                                        ) : (
                                            <button
                                                className="bc-button"
                                                disabled={pay.processing}
                                                onClick={() =>
                                                    pay.post(prefix + '/pay')
                                                }
                                            >
                                                {t(
                                                    'Open secure payment',
                                                    'የክፍያ ገጽ ይክፈቱ',
                                                )}
                                            </button>
                                        ))}
                                    {order.method === 'manual' && (
                                        <form
                                            className="bc-form"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                evidence.post(
                                                    prefix + '/evidence',
                                                    {
                                                        preserveScroll: true,
                                                        onSuccess: () =>
                                                            setSaved(true),
                                                    },
                                                );
                                            }}
                                        >
                                            <label className="bc-field">
                                                {t(
                                                    'Transfer reference for review',
                                                    'ለግምገማ የዝውውር መለያ',
                                                )}
                                                <input
                                                    minLength={3}
                                                    maxLength={300}
                                                    required
                                                    value={
                                                        evidence.data.evidence
                                                    }
                                                    onChange={(e) => {
                                                        setSaved(false);
                                                        evidence.setData(
                                                            'evidence',
                                                            e.target.value,
                                                        );
                                                    }}
                                                />
                                            </label>
                                            <button
                                                className="bc-button"
                                                disabled={evidence.processing}
                                            >
                                                {t(
                                                    'Submit for review',
                                                    'ለግምገማ ላክ',
                                                )}
                                            </button>
                                            {saved && (
                                                <p role="status">
                                                    {t(
                                                        'Reference saved. Owner review is pending.',
                                                        'መለያው ተመዝግቧል። የባለቤቱ ማረጋገጫ ይጠበቃል።',
                                                    )}
                                                </p>
                                            )}
                                            {Object.values(evidence.errors).map(
                                                (v) => (
                                                    <p
                                                        key={v}
                                                        className="bc-error"
                                                    >
                                                        {v}
                                                    </p>
                                                ),
                                            )}
                                        </form>
                                    )}
                                </>
                            )}
                            {Object.values(pay.errors)
                                .filter(
                                    (v): v is string => typeof v === 'string',
                                )
                                .map((v) => (
                                    <p key={v} className="bc-error">
                                        {v}
                                    </p>
                                ))}
                        </section>
                        {downloads.length > 0 && (
                            <section className="bc-panel bc-stack">
                                <h2>{t('Your downloads', 'የእርስዎ ፋይሎች')}</h2>
                                {downloads.map((d) => (
                                    <a
                                        className="bc-button"
                                        key={d.url}
                                        href={d.url}
                                    >
                                        <Download size={16} />
                                        {d.name}
                                    </a>
                                ))}
                                <p className="bc-small">
                                    {t(
                                        'Refresh this receipt to renew an expired download link.',
                                        'የማውረጃ አገናኝ ጊዜው ካለፈ ይህን ደረሰኝ ያድሱ።',
                                    )}
                                </p>
                            </section>
                        )}
                        {shipment && (
                            <section className="bc-panel">
                                <h2>{t('Delivery progress', 'የማድረስ ሂደት')}</h2>
                                <span className="bc-pill">
                                    {status(shipment.status)}
                                </span>
                                {shipment.reason && <p>{shipment.reason}</p>}
                            </section>
                        )}
                        {services.length > 0 && (
                            <section className="bc-panel">
                                <h2>{t('Service work', 'የአገልግሎት ሥራ')}</h2>
                                {services.map((s) => (
                                    <div
                                        className="bc-amount-line"
                                        key={s.name}
                                    >
                                        <b>{s.name}</b>
                                        <span>{status(s.status)}</span>
                                    </div>
                                ))}
                            </section>
                        )}
                        <section className="bc-panel">
                            <h2>{t('Order history', 'የትዕዛዝ ታሪክ')}</h2>
                            <ol className="bc-history">
                                {history.map((h, i) => (
                                    <li key={i}>
                                        <b>{status(h.event)}</b>
                                        <div className="bc-small">
                                            {date(h.created_at)}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    </div>
                    <div className="bc-stack">
                        <OrderSummary values={order} />
                        <section className="bc-panel">
                            <h2>{t('Items ordered', 'የታዘዙ ምርቶች')}</h2>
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
                                <h2>{t('Guest access', 'የእንግዳ መዳረሻ')}</h2>
                                <p className="bc-small">
                                    {t(
                                        'Save this private link to return to your receipt for seven days. Anyone with the link can view your order.',
                                        'በሰባት ቀናት ውስጥ ወደ ደረሰኝዎ ለመመለስ ይህን የግል አገናኝ ያስቀምጡ። አገናኙን ያገኘ ሰው ትዕዛዝዎን ማየት ይችላል።',
                                    )}
                                </p>
                                <a
                                    className="bc-text-link"
                                    href={guest_access_url}
                                >
                                    {t('Private receipt link', 'የግል ደረሰኝ አገናኝ')}
                                </a>
                            </section>
                        )}
                        <Link className="bc-text-link" href="/support">
                            {t('Order support', 'የትዕዛዝ ድጋፍ')}
                        </Link>
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}
