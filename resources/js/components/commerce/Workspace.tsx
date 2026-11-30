import { Form, Link } from "@inertiajs/react";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { StoreLayout, useStore } from "@/components/store/StoreLayout";
import "./workspace.css";

export function Workspace({
    title,
    back,
    backLabel,
    children,
}: {
    title: string;
    back?: string;
    backLabel?: string;
    children: ReactNode;
}) {
    return (
        <StoreLayout title={title} privatePage>
            <div className="bc-wrap ops-workspace">
                {back && (
                    <Link href={back} className="ops-back">
                        <ChevronLeft size={16} />
                        {backLabel}
                    </Link>
                )}
                <h1>{title}</h1>
                {children}
            </div>
        </StoreLayout>
    );
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="ops-panel">
            <h2>{title}</h2>
            {children}
        </section>
    );
}

export function Mutation({
    action,
    label,
    children,
}: {
    action: string;
    label: string;
    children?: ReactNode;
}) {
    const { t } = useStore();
    return (
        <Form action={action} method="post" options={{ preserveScroll: true }} className="ops-form">
            {({ processing, errors, recentlySuccessful }) => (
                <>
                    {children}
                    {Object.keys(errors).length > 0 && (
                        <div role="alert">{Object.values(errors).join(" ")}</div>
                    )}
                    <div className="ops-controls">
                        <button disabled={processing} type="submit">
                            {processing ? t("Saving…", "በመመዝገብ ላይ…") : label}
                        </button>
                        {recentlySuccessful && <span role="status">{t("Saved", "ተመዝግቧል")}</span>}
                    </div>
                </>
            )}
        </Form>
    );
}

const statusNames: Record<string, [string, string]> = {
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

export function EventName({ value }: { value: string }) {
    const { t } = useStore();
    const text = statusNames[value] ?? [value.replaceAll("_", " "), value.replaceAll("_", " ")];
    return t(...text);
}

export function Status({ value }: { value: string }) {
    return (
        <span className="ops-status">
            <EventName value={value} />
        </span>
    );
}

export function localTime(value: string, lang: string) {
    const time = new Date(value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00"));
    return new Intl.DateTimeFormat(lang === "am" ? "am-ET" : "en-GB", {
        timeZone: "Africa/Addis_Ababa",
        dateStyle: "medium",
        timeStyle: "short",
    }).format(time);
}
