import { Check, Circle, Clock3, Minus, Plus, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useStore } from './StoreLayout';
export { formatMoney, formatAddis } from './format';

const statusNames: Record<string, [string, string]> = {
    approved: ["Approved", "ጸድቋል"],
    suspended: ["Suspended", "ታግዷል"],
    paid: ["Paid", "ተከፍሏል"],
    active: ["Active", "ንቁ"],
    expired: ["Expired", "ጊዜው አልፏል"],
    order_created: ["Order placed", "ትዕዛዝ ተመዝግቧል"],
    payment_verified: ["Payment verified", "ክፍያ ተረጋግጧል"],
    payment_failed: ["Payment failed", "ክፍያው አልተሳካም"],
    payment_rejected: ["Payment rejected", "ክፍያው ውድቅ ተደርጓል"],
    cancellation_requested: ["Cancellation requested", "ስረዛ ተጠይቋል"],
    assignment_changed: ["Delivery assignment changed", "የማድረስ ምደባው ተቀይሯል"],
    awaiting_assignment: ["Awaiting assignment", "ምደባ በመጠበቅ ላይ"],
    ready_for_delivery: ["Ready for delivery", "ለማድረስ ዝግጁ"],
    service_processing: ["Service started", "አገልግሎት ተጀምሯል"],
    service_completed: ["Service completed", "አገልግሎት ተጠናቋል"],
    evidence_submitted: ["Payment evidence submitted", "የክፍያ ማስረጃ ቀርቧል"],
    refund_evidence_recorded: ["Refund evidence recorded", "የተመላሽ ክፍያ ማስረጃ ተመዝግቧል"],
    download_unavailable: ["Download unavailable", "ፋይሉን ማውረድ አልተቻለም"],
    pending_payment: ["Pending payment", "ክፍያ በመጠበቅ ላይ"],
    pending: ["Pending", "በጥበቃ ላይ"],
    processing: ["Processing", "በሂደት ላይ"],
    verified: ["Verified", "ተረጋግጧል"],
    cancelled: ["Cancelled", "ተሰርዟል"],
    rejected: ["Rejected", "ውድቅ ተደርጓል"],
    refunded: ["Refunded", "ገንዘብ ተመልሷል"],
    completed: ["Completed", "ተጠናቋል"],
    ready: ["Ready for delivery", "ለማድረስ ዝግጁ"],
    out_for_delivery: ["Out for delivery", "በማድረስ ላይ"],
    delivered: ["Delivered", "ደርሷል"],
    failed: ["Failed attempt", "ማድረስ አልተቻለም"],
};

export function EventLabel({ value }: { value: string }) {
    const { t } = useStore();
    const labels = statusNames[value];
    return labels ? t(...labels) : value.replaceAll('_', ' ');
}

const complete = new Set(['verified', 'payment_verified', 'completed', 'delivered', 'approved', 'paid', 'service_completed']);
const attention = new Set(['failed', 'rejected', 'payment_failed', 'payment_rejected', 'refund_evidence_recorded', 'refunded', 'expired', 'cancelled']);
const pending = new Set(['pending', 'pending_payment', 'awaiting_assignment', 'cancellation_requested']);

export function StatusPill({ value }: { value: string }) {
    const [tone, Icon] = complete.has(value) ? ['success', Check] as const :
        attention.has(value) ? ['attention', TriangleAlert] as const :
        pending.has(value) ? ['waiting', Clock3] as const : ['neutral', Circle] as const;
    return <span className="bc-state" data-tone={tone}><Icon aria-hidden="true" /><EventLabel value={value} /></span>;
}

export function PageHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
    return <div className="bc-page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

export function SectionHeader({ title, action }: { title: ReactNode; action?: ReactNode }) {
    return <div className="bc-section-heading"><h2>{title}</h2>{action}</div>;
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return <div className="bc-empty-state"><div>{children}</div>{action}</div>;
}

export function Timeline({ children }: { children: ReactNode }) {
    return <ol className="bc-timeline">{children}</ol>;
}

export function Price({ minor }: { minor: number }) {
    const { money } = useStore();
    return <span className="bc-money">{money(minor)}</span>;
}

export function QuantityStepper({ value, onChange, label, min = 1, max = 99, disabled = false }: {
    value: number; onChange: (value: number) => void; label: string; min?: number; max?: number; disabled?: boolean;
}) {
    const { t } = useStore();
    return <div className="bc-stepper" role="group" aria-label={label}>
        <button type="button" disabled={disabled || value <= min} aria-label={t('Decrease quantity of ', 'አሳንስ ') + label} onClick={() => onChange(value - 1)}><Minus aria-hidden="true" /></button>
        <output>{value}</output>
        <button type="button" disabled={disabled || value >= max} aria-label={t('Increase quantity of ', 'ጨምር ') + label} onClick={() => onChange(value + 1)}><Plus aria-hidden="true" /></button>
    </div>;
}
