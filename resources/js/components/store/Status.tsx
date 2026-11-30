import { Check, Circle, Clock3, TriangleAlert } from 'lucide-react';
import { useStore } from './StoreLayout';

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
    assignment_revoked: ["Delivery assignment revoked", "የማድረስ ምደባው ተሰርዟል"],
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
const attention = new Set(['failed', 'rejected', 'suspended', 'payment_failed', 'payment_rejected', 'refund_evidence_recorded', 'refunded', 'expired', 'cancelled']);
const pending = new Set(['pending', 'pending_payment', 'awaiting_assignment', 'cancellation_requested']);

export function StatusPill({ value }: { value: string }) {
    const [tone, Icon] = complete.has(value) ? ['success', Check] as const :
        attention.has(value) ? ['attention', TriangleAlert] as const :
        pending.has(value) ? ['waiting', Clock3] as const : ['neutral', Circle] as const;
    return <span className="bc-state" data-tone={tone}><Icon aria-hidden="true" /><EventLabel value={value} /></span>;
}
