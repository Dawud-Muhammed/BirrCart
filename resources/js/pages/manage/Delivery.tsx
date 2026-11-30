import { Phone } from "lucide-react";
import { Mutation, Panel, Status, Workspace } from "@/components/commerce/Workspace";
import { useStore } from "@/components/store/StoreLayout";

interface Assignment {
    reference: string;
    name: string;
    phone: string;
    address: string;
    zone_name: string;
    status: string;
    reason: string | null;
}

export default function Delivery({ assignments }: { assignments: Assignment[] }) {
    const { t } = useStore();
    return (
        <Workspace
            title={t("My deliveries", "የእኔ ማድረሻዎች")}
            back="/account"
            backLabel={t("My account", "መለያዬ")}
        >
            <div className="ops-column">
                {!assignments.length && (
                    <Panel title={t("No current assignments", "አሁን የተሰጠ ሥራ የለም")}>
                        <p>{t("Assigned deliveries will appear here.", "የተመደቡ ትዕዛዞች እዚህ ይታያሉ።")}</p>
                    </Panel>
                )}
                {assignments.map((a) => (
                    <Panel key={a.reference} title={a.name}>
                        <div className="ops-key">
                            <span className="ops-ref">{a.reference}</span>
                            <Status value={a.status} />
                        </div>
                        <address className="ops-address">
                            <strong>{a.zone_name}</strong>
                            <br />
                            {a.address}
                        </address>
                        <a className="ops-call" href={"tel:" + a.phone}>
                            <Phone aria-hidden="true" />
                            {a.phone}
                        </a>
                        {a.reason && <p>{a.reason}</p>}
                        <Mutation
                            action={"/delivery/" + a.reference}
                            label={
                                a.status === "out_for_delivery"
                                    ? t("Confirm delivered", "መድረሱን አረጋግጥ")
                                    : t("Start delivery", "ማድረስ ጀምር")
                            }
                        >
                            <input
                                type="hidden"
                                name="status"
                                value={
                                    a.status === "out_for_delivery"
                                        ? "delivered"
                                        : "out_for_delivery"
                                }
                            />
                        </Mutation>
                        {a.status === "out_for_delivery" && (
                            <details>
                                <summary>{t("Record a failed attempt", "ያልተሳካ ሙከራ ይመዝግቡ")}</summary>
                                <Mutation
                                    action={"/delivery/" + a.reference}
                                    label={t("Save failed attempt", "ምክንያቱን አስቀምጥ")}
                                >
                                    <input type="hidden" name="status" value="failed" />
                                    <label>
                                        {t("Reason", "ምክንያት")}
                                        <textarea name="reason" maxLength={300} required />
                                    </label>
                                </Mutation>
                            </details>
                        )}
                    </Panel>
                ))}
            </div>
        </Workspace>
    );
}
