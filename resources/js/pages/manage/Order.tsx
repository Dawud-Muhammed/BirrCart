import { useOperationalCopy } from "@/locales/operations";
import { PackageCheck } from "lucide-react";
import { Timeline } from "@/components/store/system";
import {
    EventName,
    Mutation,
    Panel,
    Status,
    Workspace,
    localTime,
} from "@/components/commerce/Workspace";
import { useStore } from "@/components/store/StoreLayout";

interface OrderRecord {
    reference: string;
    name: string;
    email: string;
    phone: string | null;
    address: string | null;
    zone_name: string | null;
    status: string;
    payment_status: string;
    subtotal_minor: number;
    delivery_minor: number;
    discount_minor: number;
    total_minor: number;
    created_at: string;
}
interface Props {
    order: OrderRecord;
    items: { name: string; kind: string; quantity: number; total_minor: number }[];
    payment: {
        method: string;
        mode: string;
        evidence: string | null;
        provider_reference: string | null;
        reviewed_at: string | null;
        review_note: string | null;
        issue: string | null;
        last_checked_at: string | null;
    };
    shipment: { status: string; staff_id: number | null; reason: string | null } | null;
    services: { id: number; name: string; quantity: number; brief: string; status: string }[];
    staff: { id: number; name: string }[];
    history: { event: string; note: string | null; actor: string | null; created_at: string }[];
    policies: { cancel: boolean; refund: boolean; manual: boolean };
}

export default function Order({
    order,
    items,
    payment,
    shipment,
    services,
    staff,
    history,
    policies,
}: Props) {
    const word = useOperationalCopy();
    const { t, lang, money } = useStore();
    const base = "/owner/orders/" + order.reference;
    const pending = order.status === "pending_payment";
    const paid = order.payment_status === "verified";
    const manualReview =
        pending &&
        ((payment.method === "manual" && payment.evidence) ||
            (policies.manual && payment.issue === "transaction_mismatch"));
    const totals = [
        [t("Items", "ዕቃዎች"), money(order.subtotal_minor)],
        [t("Discount", "ቅናሽ"), money(order.discount_minor)],
        [t("Delivery", "ማድረሻ"), money(order.delivery_minor)],
        [t("Total", "ጠቅላላ"), money(order.total_minor)],
    ];
    return (
        <Workspace
            title={t("Order details", "የትዕዛዝ ዝርዝር")}
            back="/owner/orders"
            backLabel={t("All orders", "ሁሉም ትዕዛዞች")}
        >
            <div className="ops-record-heading">
                <dl className="ops-facts">
                    <div>
                        <dt>{t("Order number", "የትዕዛዝ ቁጥር")}</dt>
                        <dd className="ops-ref">{order.reference}</dd>
                    </div>
                    <div>
                        <dt>{t("Customer", "ደንበኛ")}</dt>
                        <dd>{order.name}</dd>
                    </div>
                    <div>
                        <dt>{t("Placed", "የታዘዘበት ቀን")}</dt>
                        <dd>
                            <time dateTime={order.created_at}>
                                {localTime(order.created_at, lang)}
                            </time>
                        </dd>
                    </div>
                </dl>
                <Status value={order.status} />
            </div>
            <div className="ops-grid">
                <div className="ops-column">
                    <Panel title={t("Payment", "ክፍያ")} variant="highlight">
                        <div className="ops-key ops-balance">
                            <strong>{money(order.total_minor)}</strong>
                            <Status
                                value={
                                    order.payment_status === "failed"
                                        ? "payment_failed"
                                        : order.payment_status
                                }
                            />
                        </div>
                        <dl className="ops-facts">
                            <div>
                                <dt>{t("Method", "የክፍያ ዘዴ")}</dt>
                                <dd>{word(payment.method)}</dd>
                            </div>
                            <div>
                                <dt>{t("Mode", "የክፍያ ሁነታ")}</dt>
                                <dd>{word(payment.mode)}</dd>
                            </div>
                        </dl>
                        {payment.provider_reference && (
                            <p className="ops-ref">
                                {t("Provider reference", "የክፍያ አቅራቢ ማጣቀሻ")}
                                <br />
                                {payment.provider_reference}
                            </p>
                        )}
                        {payment.evidence && (
                            <p>
                                {t("Buyer evidence", "የደንበኛ ማስረጃ")}
                                <br />
                                {payment.evidence}
                            </p>
                        )}
                        {payment.review_note && <p>{payment.review_note}</p>}
                        {payment.issue && (
                            <p role="status">{word(payment.issue.replaceAll("_", " "))}</p>
                        )}
                        {payment.last_checked_at && (
                            <p>
                                {t("Last checked", "መጨረሻ የተፈተሸው")}{" "}
                                <time dateTime={payment.last_checked_at}>
                                    {localTime(payment.last_checked_at, lang)}
                                </time>
                            </p>
                        )}
                        {pending && payment.method === "chapa" && (
                            <Mutation
                                action={base + "/reconcile"}
                                label={t("Check provider status", "የክፍያ ሁኔታን ፈትሽ")}
                            />
                        )}
                        {manualReview && (
                            <details>
                                <summary>{t("Review settled payment", "የደረሰውን ክፍያ ይመርምሩ")}</summary>
                                <Mutation
                                    action={base + "/review"}
                                    label={t("Approve verified payment", "ክፍያ አረጋግጥ")}
                                >
                                    <input type="hidden" name="decision" value="approve" />
                                    <label>
                                        {t("Receiving ledger reference", "የተቀባይ ሂሳብ ማጣቀሻ")}
                                        <input name="reference" required maxLength={160} />
                                    </label>
                                    <label>
                                        {t(
                                            "Settled amount in santim (ETB × 100)",
                                            "የደረሰ መጠን በሳንቲም",
                                        )}
                                        <input
                                            name="amount_minor"
                                            inputMode="numeric"
                                            type="number"
                                            min="0"
                                            required
                                        />
                                    </label>
                                    <label>
                                        {t("Ledger currency", "የክፍያ ምንዛሬ")}
                                        <input
                                            name="currency"
                                            placeholder="ETB"
                                            maxLength={3}
                                            required
                                        />
                                    </label>
                                    <label>
                                        {t(
                                            "Merchant account and evidence checked",
                                            "የተመረመረው ሂሳብና ማስረጃ",
                                        )}
                                        <textarea name="note" maxLength={500} required />
                                    </label>
                                </Mutation>
                                {payment.method === "manual" && (
                                    <Mutation
                                        action={base + "/review"}
                                        label={t(
                                            "Reject evidence and cancel order",
                                            "ማስረጃውን ውድቅ አድርግና ትዕዛዙን ሰርዝ",
                                        )}
                                    >
                                        <input type="hidden" name="decision" value="reject" />
                                        <label>
                                            {t("Rejection reason", "ውድቅ የተደረገበት ምክንያት")}
                                            <textarea name="note" required maxLength={500} />
                                        </label>
                                    </Mutation>
                                )}
                            </details>
                        )}
                    </Panel>
                    {shipment && (
                        <Panel title={t("Delivery assignment", "የማድረስ ምደባ")}>
                            <div className="ops-key">
                                <PackageCheck aria-hidden="true" />
                                <Status value={shipment.status} />
                            </div>
                            <p>
                                <strong>{order.name}</strong>
                                <br />
                                {[order.zone_name, order.address].filter(Boolean).join(", ")}
                                <br />
                                {order.phone}
                            </p>
                            {shipment.reason && <p>{shipment.reason}</p>}
                            {paid && shipment.status !== "delivered" && (
                                <Mutation
                                    action={base + "/assignment"}
                                    label={t("Save assignment", "ምደባ አስቀምጥ")}
                                >
                                    <label>
                                        {t("Delivery staff", "የማድረስ ሠራተኛ")}
                                        <select
                                            name="staff_id"
                                            defaultValue={shipment.staff_id ?? ""}
                                        >
                                            <option value="">{t("Unassigned", "ያልተመደበ")}</option>
                                            {staff.map((s) => (
                                                <option key={s.id} value={s.id}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                </Mutation>
                            )}
                        </Panel>
                    )}
                    {services.map((s) => (
                        <Panel key={s.id} title={s.name}>
                            <Status value={s.status} />
                            <p>{s.brief}</p>
                            {paid && ["pending", "processing"].includes(s.status) && (
                                <Mutation
                                    action={base + "/services/" + s.id}
                                    label={
                                        s.status === "pending"
                                            ? t("Start service", "አገልግሎት ጀምር")
                                            : t("Mark completed", "ተጠናቋል ብለው ይመዝግቡ")
                                    }
                                >
                                    <input
                                        type="hidden"
                                        name="status"
                                        value={s.status === "pending" ? "processing" : "completed"}
                                    />
                                </Mutation>
                            )}
                        </Panel>
                    ))}
                </div>
                <div className="ops-column">
                    <Panel title={t("Order summary", "የትዕዛዝ ማጠቃለያ")}>
                        {items.map((i, index) => (
                            <div key={index} className="ops-key">
                                <span>
                                    {i.quantity} × {i.name}
                                </span>
                                <strong>{money(i.total_minor)}</strong>
                            </div>
                        ))}
                        <dl>
                            {totals.map(([key, n]) => (
                                <div className="ops-key" key={key}>
                                    <dt>{key}</dt>
                                    <dd>{n}</dd>
                                </div>
                            ))}
                        </dl>
                        <p>{order.email}</p>
                    </Panel>
                    <Panel title={t("History", "ታሪክ")}>
                        <Timeline>
                            {history.map((h, i) => (
                                <li key={i}>
                                    <strong>
                                        <EventName value={h.event} />
                                    </strong>
                                    {h.actor && <span className="ops-actor">{h.actor}</span>}
                                    <br />
                                    <time dateTime={h.created_at}>
                                        {localTime(h.created_at, lang)}
                                    </time>
                                    {h.note && <p>{h.note}</p>}
                                </li>
                            ))}
                        </Timeline>
                    </Panel>
                    {((pending && policies.cancel) || (paid && policies.refund)) && (
                        <Panel title={t("Order adjustments", "የትዕዛዝ ማስተካከያዎች")}>
                            <details>
                                <summary>
                                    {pending
                                        ? t("Cancel unpaid order", "ያልተከፈለውን ሰርዝ")
                                        : t("Record a settled full refund", "የተመለሰውን ገንዘብ መዝግብ")}
                                </summary>
                                <Mutation
                                    action={base + "/close"}
                                    label={
                                        pending
                                            ? t("Confirm cancellation", "መሰረዙን አረጋግጥ")
                                            : t("Record refund", "ተመላሽ ክፍያ መዝግብ")
                                    }
                                >
                                    <input
                                        type="hidden"
                                        name="action"
                                        value={pending ? "cancel" : "refund"}
                                    />
                                    <label>
                                        {pending
                                            ? t("Reason", "ምክንያት")
                                            : t(
                                                  "Refund settlement reference and evidence",
                                                  "የተመላሽ ክፍያ ማስረጃ",
                                              )}
                                        <textarea name="reason" required maxLength={500} />
                                    </label>
                                </Mutation>
                            </details>
                        </Panel>
                    )}
                </div>
            </div>
        </Workspace>
    );
}
