import { Link } from "@inertiajs/react";
import { ArrowUpRight } from "lucide-react";
import { Panel, Status, Workspace, localTime } from "@/components/commerce/Workspace";
import { useStore } from "@/components/store/StoreLayout";

interface Row {
    reference: string;
    name: string;
    total_minor: number;
    created_at: string;
    status: string;
    payment_status: string;
    shipment_status: string | null;
}
interface Props {
    orders: {
        data: Row[];
        prev_page_url: string | null;
        next_page_url: string | null;
        total: number;
    };
    filters: { q?: string; view?: string };
}

export default function Orders({ orders, filters }: Props) {
    const { t, money, lang } = useStore();
    const views = [
        ["all", t("All orders", "ሁሉም ትዕዛዞች")],
        ["pending_payment", t("Pending payment", "ክፍያ በጥበቃ ላይ")],
        ["review", t("Payment review", "የክፍያ ምርመራ")],
        ["unassigned", t("Unassigned deliveries", "ያልተመደቡ")],
        ["active", t("Active deliveries", "በማድረስ ላይ")],
        ["failed", t("Failed attempts", "ያልደረሱ")],
        ["completed", t("Completed orders", "የተጠናቀቁ")],
    ];
    return (
        <Workspace
            title={t("Orders", "ትዕዛዞች")}
            back="/owner"
            backLabel={t("Owner dashboard", "የባለቤት መቆጣጠሪያ")}
        >
            <form action="/owner/orders" method="get" className="ops-search">
                <label>
                    {t("Customer or order number", "ደንበኛ ወይም የትዕዛዝ ቁጥር")}
                    <input type="search" name="q" defaultValue={filters.q} />
                </label>
                <label>
                    {t("View", "ምድብ")}
                    <select name="view" defaultValue={filters.view ?? "all"}>
                        {views.map(([id, label]) => (
                            <option key={id} value={id}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <button>{t("Find orders", "ትዕዛዞችን ፈልግ")}</button>
            </form>
            <Panel title={t("Order results", "የፍለጋ ውጤቶች") + " · " + orders.total}>
                {orders.data.length === 0 && (
                    <p>{t("No orders match this view.", "ለዚህ ፍለጋ ትዕዛዝ የለም።")}</p>
                )}
                {orders.data.map((o) => (
                    <Link
                        href={"/owner/orders/" + o.reference}
                        className="ops-link"
                        key={o.reference}
                    >
                        <div>
                            <strong>{o.name}</strong>
                            <p className="ops-ref">{o.reference}</p>
                            <small>{localTime(o.created_at, lang)}</small>
                        </div>
                        <Status value={o.status} />
                        <strong>
                            {money(o.total_minor)}{" "}
                            <ArrowUpRight
                                size={15}
                                aria-hidden="true"
                                style={{ display: "inline" }}
                            />
                        </strong>
                    </Link>
                ))}
                <nav className="ops-controls">
                    {orders.prev_page_url && (
                        <Link href={orders.prev_page_url}>{t("Previous", "ቀዳሚ")}</Link>
                    )}
                    {orders.next_page_url && (
                        <Link href={orders.next_page_url}>{t("Next", "ቀጣይ")}</Link>
                    )}
                </nav>
            </Panel>
        </Workspace>
    );
}
