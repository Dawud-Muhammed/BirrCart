import { Link } from "@inertiajs/react";
import { ChevronDown, ClipboardList, LayoutDashboard, Search, Settings2, X } from "lucide-react";
import { useState, useRef } from "react";
import { Table } from "@/components/store/Fields";
import { PageHeader } from "@/components/store/system";
import { useOperationalCopy } from "@/locales/operations";
import { StoreLayout, useStore } from "../../components/store/StoreLayout";
import { Editor, SettingsForm } from "./editor";
import type { Option, Settings } from "./editor";
import { ActionForm, AddisDate, Pager } from "./shared";
import type { Cell, Paged, Row } from "./shared";

interface Reports {
    orders: number;
    completed: number;
    grossMinor: number;
    refundMinor: number;
    deliveryMinor: number;
    refundedDeliveryMinor: number;
    services: number;
    unassigned: number;
    active: number;
    failed: number;
    delivered: number;
    groups: Record<string, { label: string; minor: number; quantity: number }[]>;
}
interface Props {
    section: string;
    sections: Record<string, string>;
    reports?: Reports;
    options?: Option[];
    records?: Paged<Row>;
    settings?: Settings;
    prizeWeight?: number;
    query?: string;
    status?: string;
}
const columns: Record<string, string[]> = {
    products: ["name", "kind", "category", "price_minor", "stock", "active"],
    bundles: ["bundle", "product", "quantity"],
    promotions: ["name", "product", "price_minor", "starts_at", "ends_at", "active"],
    files: ["name", "product", "active"],
    zones: ["name", "fee_minor", "active"],
    homepage: ["title", "slot", "active"],
    prizes: ["name", "kind", "weight", "active"],
    affiliates: ["name", "code", "status"],
    commissions: [
        "affiliate",
        "amount_minor",
        "status",
        "payable_at",
        "adjustment_minor",
        "payout_reference",
    ],
    redemptions: ["label", "order", "created_at", "redeemed_at"],
    history: ["subject", "subject_id", "actor", "action", "created_at", "changes"],
    staff: ["name", "email"],
    jobs: ["uuid", "queue", "failed_at"],
};
const filterOptions: Record<string, string[]> = {
    affiliates: ["pending", "approved", "rejected", "suspended"],
    commissions: ["pending", "approved", "paid", "rejected"],
    redemptions: ["used", "unused"],
};
const canCreate = [
    "products",
    "bundles",
    "promotions",
    "files",
    "zones",
    "homepage",
    "prizes",
    "staff",
];
const captions: Record<string, string> = {
    bundles: "Add an individual item to a bundle or edit its quantity.",
    files: "Upload a file for a digital product or replace an active version.",
    commissions:
        "Approve eligible earnings, record a completed transfer, or inspect a refund adjustment.",
    staff: "Grant delivery access to an existing verified account. Revoking access removes its active assignments.",
    redemptions: "See who received a reward, when it expires, and which order used it.",
    jobs: "After fixing the problem, retry the task.",
};
const labels: Record<string, string> = {
    price_minor: "Price",
    fee_minor: "Delivery fee",
    amount_minor: "Commission",
    adjustment_minor: "Adjustment",
    weight: "Odds",
    subject_id: "Record",
    uuid: "Task number",
    queue: "Task group",
    commission_bps: "Commission (%)",
    active: "Visibility",
};
function cellDisplay(
    key: string,
    value: Cell,
    money: (minor: number) => string,
    word: (label: string) => string,
): React.ReactNode {
    if (value === null || value === undefined) return "—";
    if (key.endsWith("_minor")) return money(Number(value));
    if (key.endsWith("_at")) return <AddisDate value={String(value)} />;
    if (key === "weight" || key === "commission_bps") return Number(value) / 100 + "%";
    if (key === "active") return word(value ? "Active" : "Inactive");
    if (key === "changes") {
        let changes: unknown = value;
        if (typeof value === "string") {
            try {
                changes = JSON.parse(value);
            } catch {
                return value;
            }
        }
        if (typeof changes === "string" || typeof changes === "number") return changes;
        if (!changes || typeof changes !== "object") return "—";
        const entries = Object.entries(changes);
        if (!entries.length) return "—";
        return (
            <details>
                <summary>{word("Details")}</summary>
                <dl className="bc-audit-fields">
                    {entries.map(([field, next]) => (
                        <div key={field}>
                            <dt>{word(labels[field] ?? field.replaceAll("_", " "))}</dt>
                            <dd>{Array.isArray(next)
                                ? next.map((item) => word(String(item))).join(", ")
                                : typeof next === "boolean"
                                  ? word(next ? "Yes" : "No")
                                  : typeof next === "object" && next !== null
                                    ? <ul>{Object.entries(next).map(([k, v]) => <li key={k}>{word(k.replaceAll("_", " "))} · {String(v)}</li>)}</ul>
                                    : cellDisplay(field, next, money, word)}</dd>
                        </div>
                    ))}
                </dl>
            </details>
        );
    }
    if (["kind", "slot", "status", "subject", "action"].includes(key)) return word(String(value).replaceAll("_", " "));
    return String(value);
}
function ReportView({ report, full }: { report: Reports; full: boolean }) {
    const { money } = useStore();
    const word = useOperationalCopy();
    const stats = [
        ["Gross merchandise sales", money(report.grossMinor)],
        ["Merchandise refunds", money(report.refundMinor)],
        ["Total orders", report.orders],
        ["Completed orders", report.completed],
        ["Delivery fees collected", money(report.deliveryMinor)],
        ["Delivery fees refunded", money(report.refundedDeliveryMinor)],
        ["Service work orders", report.services],
    ];
    return (
        <>
            <div className="bc-stats">
                {stats.slice(0, full ? 7 : 4).map(([k, v]) => (
                    <div key={k} className="bc-stat">
                        <span>{word(String(k))}</span>
                        <strong>{v}</strong>
                    </div>
                ))}
            </div>
            <p className="bc-note">
                {word(
                    "Gross merchandise sales include paid orders after discounts, before refunds and excluding delivery. Figures are in Ethiopian birr.",
                )}
            </p>
            <section className="bc-card">
                <div className="bc-card-head">
                    <h2>{word("Delivery desk")}</h2>
                    <Link href="/owner/orders">{word("Manage orders")}</Link>
                </div>
                <dl className="bc-kv">
                    {[
                        ["Unassigned", report.unassigned],
                        ["Active", report.active],
                        ["Failed attempt", report.failed],
                        ["Delivered", report.delivered],
                    ].map(([name, v]) => (
                        <div key={name}>
                            <dt>{word(String(name))}</dt>
                            <dd>{v}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            {full && (
                <>
                    <a className="bc-text-link" href="/owner/reports/export">
                        {word("Download sales report (CSV)")}
                    </a>
                    <p className="bc-note">
                        {word(
                            "Item, category, bundle and promotion figures use order-line prices before order-wide rewards. Affiliate figures use paid merchandise totals after rewards. Refunds are reported separately.",
                        )}
                    </p>
                    {Object.entries(report.groups).map(([name, rows]) => (
                        <section key={name} className="bc-card">
                            {rows.length ? (
                                <Table
                                    caption={word(name)}
                                    headings={[
                                        word("Sales group"),
                                        name === "Affiliate-generated sales"
                                            ? word("orders")
                                            : word("units"),
                                        word("Sales (ETB)"),
                                    ]}
                                    rows={rows.map((row, index) => ({
                                        key: String(index),
                                        heading:
                                            name === "By product type"
                                                ? word(row.label)
                                                : row.label,
                                        cells: [row.quantity, money(Number(row.minor))],
                                    }))}
                                />
                            ) : (
                                <>
                                    <h2>{word(name)}</h2>
                                    <p>{word("No paid sales to report.")}</p>
                                </>
                            )}
                        </section>
                    ))}
                </>
            )}
        </>
    );
}

function Workspace({
    section,
    sections,
    reports,
    options = [],
    records,
    settings,
    prizeWeight = 0,
    query = "",
    status = "",
}: Props) {
    const { money } = useStore();
    const word = useOperationalCopy();
    const [editing, setEditing] = useState<Row | null>(null);
    const [saved, setSaved] = useState(false);
    const title = word(sections[section] ?? "Store overview");
    const lastEditorTrigger = useRef<HTMLElement | null>(null);
    const closeEditor = () => {
        setEditing(null);
        requestAnimationFrame(() => lastEditorTrigger.current?.focus());
    };
    const filters =
        filterOptions[section] ??
        (columns[section]?.includes("active") ? ["active", "inactive"] : []);
    const openEditor = (row: Row) => {
        setSaved(false);
        lastEditorTrigger.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEditing(row);
        requestAnimationFrame(() => document.getElementById("bc-edit-title")?.focus());
    };
    const navigation = (
        <nav aria-label={word("Owner workspace")}>
            <Link href="/owner" aria-current={section === "overview" ? "page" : undefined}>
                <LayoutDashboard aria-hidden="true" /> {word("Overview")}
            </Link>
            <Link href="/owner/orders">
                <ClipboardList aria-hidden="true" /> {word("Orders & delivery")}
            </Link>
            <Link href="/owner/operations">{word("Operational metrics")}</Link>
            {Object.entries(sections).map(([key, title]) => (
                <Link
                    aria-current={section === key ? "page" : undefined}
                    key={key}
                    href={"/owner/manage/" + key}
                >
                    {word(title)}
                </Link>
            ))}
        </nav>
    );
    return (
        <StoreLayout title={title} privatePage>
            <div className="bc-wrap bc-work">
                <PageHeader title={title} />
                <div className="bc-owner-layout">
                    <aside className="bc-side bc-desktop-worknav">{navigation}</aside>
                    <details className="bc-side bc-mobile-worknav">
                        <summary>
                            <Settings2 aria-hidden="true" /> {word("Workspace navigation")}
                            <ChevronDown size={16} />
                        </summary>
                        {navigation}
                    </details>
                    <div className="bc-main">
                        {reports && <ReportView report={reports} full={section === "reports"} />}
                        {settings && (
                            <section className="bc-card">
                                <SettingsForm settings={settings} prizeWeight={prizeWeight} />
                            </section>
                        )}
                        {section === "overview" && (
                            <section className="bc-card">
                                <h2>{word("Store operations")}</h2>
                                <div className="bc-tiles">
                                    {[
                                        "products",
                                        "promotions",
                                        "staff",
                                        "commissions",
                                        "settings",
                                        "reports",
                                    ].map((key) => (
                                        <Link key={key} href={"/owner/manage/" + key}>
                                            {word(sections[key])}{" "}
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                        {records && (
                            <>
                                <div className="bc-card-head">
                                    <p>
                                        {captions[section]
                                            ? word(captions[section])
                                            : records.total + " " + word("records")}
                                    </p>
                                    {canCreate.includes(section) && (
                                        <button
                                            className="bc-button"
                                            onClick={() => openEditor({})}
                                        >
                                            {section === "staff"
                                                ? word("Grant access")
                                                : section === "files"
                                                  ? word("Upload file")
                                                  : word("Add record")}
                                        </button>
                                    )}
                                </div>
                                {saved && (
                                    <p role="status" className="bc-tag">
                                        {word("Changes saved")}
                                    </p>
                                )}
                                {editing && (
                                    <section className="bc-card">
                                        <div className="bc-card-head">
                                            <h2 id="bc-edit-title" tabIndex={-1}>
                                                {editing.id || editing.bundle_id
                                                    ? word("Update record")
                                                    : word("New record")}
                                            </h2>
                                            <button
                                                type="button"
                                                aria-label={word("Close editor")}
                                                className="bc-icon"
                                                onClick={closeEditor}
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                        <Editor
                                            key={JSON.stringify(editing)}
                                            section={section}
                                            row={editing}
                                            options={options}
                                            onSaved={() => {
                                                setSaved(true);
                                                closeEditor();
                                            }}
                                        />
                                    </section>
                                )}
                                <form className="bc-search" method="get">
                                    <label>
                                        <span className="sr-only">{word("Search this list")}</span>
                                        <input
                                            type="search"
                                            name="q"
                                            defaultValue={query}
                                            placeholder={word("Search this list")}
                                        />
                                    </label>
                                    {!!filters.length && (
                                        <label>
                                            <span className="sr-only">
                                                {word("Filter by status")}
                                            </span>
                                            <select name="status" defaultValue={status}>
                                                <option value="">{word("All statuses")}</option>
                                                {filters.map((f) => (
                                                    <option key={f} value={f}>
                                                        {word(f)}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    )}
                                    <button
                                        type="submit"
                                        className="bc-icon"
                                        aria-label={word("Apply search and filters")}
                                    >
                                        <Search size={18} />
                                    </button>
                                </form>
                                {records.data.length ? (
                                    <div className="bc-records">
                                        {records.data.map((row, i) => (
                                            <article key={String(row.id ?? i)} className="bc-card">
                                                <dl className="bc-record">
                                                    {columns[section]?.map((key) => (
                                                        <div key={key}>
                                                            <dt>
                                                                {word(
                                                                    labels[key] ||
                                                                        key.replaceAll("_", " "),
                                                                )}
                                                            </dt>
                                                            <dd>
                                                                {cellDisplay(
                                                                    key,
                                                                    row[key],
                                                                    money,
                                                                    word,
                                                                )}
                                                            </dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                                {(canCreate.includes(section) ||
                                                    ["commissions", "affiliates"].includes(
                                                        section,
                                                    )) &&
                                                    !(section === "files" && !row.active) &&
                                                    !(
                                                        section === "commissions" &&
                                                        ["paid", "rejected"].includes(
                                                            String(row.status),
                                                        )
                                                    ) && (
                                                        <button
                                                            className="bc-link"
                                                            onClick={() => openEditor(row)}
                                                        >
                                                            {section === "files"
                                                                ? word("Replace file")
                                                                : section === "commissions" ||
                                                                    section === "affiliates"
                                                                  ? word("Review")
                                                                  : word("Edit record")}{" "}
                                                        </button>
                                                    )}
                                                {section === "jobs" && (
                                                    <ActionForm
                                                        url="/owner/manage/jobs"
                                                        submitText={word("Retry task")}
                                                    >
                                                        <input
                                                            type="hidden"
                                                            name="uuid"
                                                            value={String(row.uuid)}
                                                        />
                                                    </ActionForm>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                ) : (
                                    <section className="bc-card">
                                        <h2>{word("No matching records")}</h2>
                                        <p>
                                            {query || status
                                                ? word("Try another search or clear the filters.")
                                                : word(
                                                      "Records will appear here as the store is used.",
                                                  )}
                                        </p>
                                    </section>
                                )}
                                <Pager page={records} />
                            </>
                        )}
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}

export default function Owner(props: Props) {
    return <Workspace key={props.section} {...props} />;
}
