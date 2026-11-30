import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    ChevronDown,
    ClipboardList,
    LayoutDashboard,
    Search,
    Settings2,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import { Editor, SettingsForm } from './editor';
import type { Option, Settings } from './editor';
import { ActionForm, AddisDate, Pager } from './shared';
import type { Cell, Paged, Row } from './shared';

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
    groups: Record<
        string,
        { label: string; minor: number; quantity: number }[]
    >;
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
    products: ['name', 'kind', 'category', 'price_minor', 'stock', 'active'],
    bundles: ['bundle', 'product', 'quantity'],
    promotions: [
        'name',
        'product',
        'price_minor',
        'starts_at',
        'ends_at',
        'active',
    ],
    files: ['name', 'product', 'active'],
    zones: ['name', 'fee_minor', 'active'],
    homepage: ['title', 'slot', 'active'],
    prizes: ['name', 'kind', 'weight', 'active'],
    affiliates: ['name', 'code', 'status'],
    commissions: [
        'affiliate',
        'amount_minor',
        'status',
        'payable_at',
        'adjustment_minor',
        'payout_reference',
    ],
    redemptions: ['label', 'order', 'created_at', 'redeemed_at'],
    history: [
        'subject',
        'subject_id',
        'actor',
        'action',
        'created_at',
        'changes',
    ],
    staff: ['name', 'email'],
    jobs: ['uuid', 'queue', 'failed_at'],
};
const filterOptions: Record<string, string[]> = {
    affiliates: ['pending', 'approved', 'rejected', 'suspended'],
    commissions: ['pending', 'approved', 'paid', 'rejected'],
    redemptions: ['used', 'unused'],
};
const canCreate = [
    'products',
    'bundles',
    'promotions',
    'files',
    'zones',
    'homepage',
    'prizes',
    'staff',
];
const captions: Record<string, string> = {
    bundles: 'Add an individual item to a bundle or edit its quantity.',
    files: 'Upload a file for a digital product or replace an active version.',
    commissions:
        'Approve eligible earnings, record a completed transfer, or inspect a refund adjustment.',
    staff: 'Grant delivery access to an existing verified account. Revoking access removes its active assignments.',
    redemptions: 'Review reward issuance, expiry and redeemed orders.',
    jobs: 'Retry a failed queued operation after correcting its underlying issue.',
};
const labels: Record<string, string> = {
    price_minor: 'Price',
    fee_minor: 'Delivery fee',
    amount_minor: 'Commission',
    adjustment_minor: 'Adjustment',
    weight: 'Odds',
    subject_id: 'Record',
    active: 'Visibility',
};
function cellDisplay(
    key: string,
    value: Cell,
    money: (minor: number) => string,
) {
    if (value === null || value === undefined) return '—';
    if (key.endsWith('_minor')) return money(Number(value));
    if (key.endsWith('_at')) return <AddisDate value={String(value)} />;
    if (key === 'weight') return Number(value) / 100 + '%';
    if (key === 'active') return value ? 'Active' : 'Inactive';
    if (key === 'changes')
        return (
            <details>
                <summary>Details</summary>
                <pre>
                    {JSON.stringify(
                        typeof value === 'string' ? JSON.parse(value) : value,
                        null,
                        2,
                    )}
                </pre>
            </details>
        );
    return String(value);
}
function ReportView({ report, full }: { report: Reports; full: boolean }) {
    const { money } = useStore();
    const stats = [
        ['Gross merchandise sales', money(report.grossMinor)],
        ['Merchandise refunds', money(report.refundMinor)],
        ['Total orders', report.orders],
        ['Completed orders', report.completed],
        ['Delivery fees collected', money(report.deliveryMinor)],
        ['Delivery fees refunded', money(report.refundedDeliveryMinor)],
        ['Service work orders', report.services],
    ];
    return (
        <>
            <div className="bc-stats">
                {stats.slice(0, full ? 7 : 4).map(([k, v]) => (
                    <div key={k} className="bc-stat">
                        <span>{k}</span>
                        <strong>{v}</strong>
                    </div>
                ))}
            </div>
            <p className="bc-note">
                Gross merchandise sales include paid orders after discounts,
                before refunds and excluding delivery. Figures are in Ethiopian
                birr.
            </p>
            <section className="bc-card">
                <div className="bc-card-head">
                    <h2>Delivery desk</h2>
                    <Link href="/owner/orders">
                        Manage orders <ArrowUpRight size={16} />
                    </Link>
                </div>
                <dl className="bc-kv">
                    {[
                        ['Unassigned', report.unassigned],
                        ['Active', report.active],
                        ['Failed attempt', report.failed],
                        ['Delivered', report.delivered],
                    ].map(([name, v]) => (
                        <div key={name}>
                            <dt>{name}</dt>
                            <dd>{v}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            {full && (
                <>
                    <a className="bc-text-link" href="/owner/reports/export">
                        Download sales report (CSV)
                    </a>
                    <p className="bc-note">
                        Item, category, bundle and promotion figures use
                        order-line prices before order-wide rewards. Affiliate
                        figures use paid merchandise totals after rewards.
                        Refunds are reported separately.
                    </p>
                    {Object.entries(report.groups).map(([name, rows]) => (
                        <section key={name} className="bc-card">
                            <h2>{name}</h2>
                            {rows.length ? (
                                <div className="bc-rows">
                                    {rows.map((row, i) => (
                                        <div key={i} className="bc-entry">
                                            <strong>{row.label}</strong>
                                            <span>
                                                {row.quantity}{' '}
                                                {name ===
                                                'Affiliate-generated sales'
                                                    ? 'orders'
                                                    : 'units'}{' '}
                                                · {money(Number(row.minor))}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p>No paid sales to report.</p>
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
    query = '',
    status = '',
}: Props) {
    const { money } = useStore();
    const [editing, setEditing] = useState<Row | null>(null);
    const [saved, setSaved] = useState(false);
    const title = sections[section] ?? 'Store overview';
    const filters =
        filterOptions[section] ??
        (columns[section]?.includes('active') ? ['active', 'inactive'] : []);
    const openEditor = (row: Row) => {
        setSaved(false);
        setEditing(row);
        requestAnimationFrame(() =>
            document.getElementById('bc-edit-title')?.focus(),
        );
    };
    const navigation = (
        <nav aria-label="Owner workspace">
            <Link href="/owner">
                <LayoutDashboard size={16} /> Overview
            </Link>
            <Link href="/owner/orders">
                <ClipboardList size={16} /> Orders &amp; delivery
            </Link>
            <Link href="/owner/operations">Operational metrics</Link>
            {Object.entries(sections).map(([key, title]) => (
                <Link
                    aria-current={section === key ? 'page' : undefined}
                    key={key}
                    href={'/owner/manage/' + key}
                >
                    {title}
                </Link>
            ))}
        </nav>
    );
    return (
        <StoreLayout title={title} privatePage>
            <div className="bc-work">
                <p className="bc-overline">BirrCart operations</p>
                <h1>{title}</h1>
                <div className="bc-owner-layout">
                    <aside className="bc-side bc-desktop-worknav">
                        {navigation}
                    </aside>
                    <details className="bc-side bc-mobile-worknav">
                        <summary>
                            <Settings2 size={16} /> Workspace navigation{' '}
                            <ChevronDown size={16} />
                        </summary>
                        {navigation}
                    </details>
                    <div className="bc-main">
                        {reports && (
                            <ReportView
                                report={reports}
                                full={section === 'reports'}
                            />
                        )}
                        {settings && (
                            <section className="bc-card">
                                <SettingsForm
                                    settings={settings}
                                    prizeWeight={prizeWeight}
                                />
                            </section>
                        )}
                        {section === 'overview' && (
                            <section className="bc-card">
                                <h2>Store operations</h2>
                                <div className="bc-tiles">
                                    {[
                                        'products',
                                        'promotions',
                                        'staff',
                                        'commissions',
                                        'settings',
                                        'reports',
                                    ].map((key) => (
                                        <Link
                                            key={key}
                                            href={'/owner/manage/' + key}
                                        >
                                            {sections[key]}{' '}
                                            <ArrowUpRight size={16} />
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                        {records && (
                            <>
                                <div className="bc-card-head">
                                    <p>
                                        {captions[section] ||
                                            records.total + ' records'}
                                    </p>
                                    {canCreate.includes(section) && (
                                        <button
                                            className="bc-button"
                                            onClick={() => openEditor({})}
                                        >
                                            {section === 'staff'
                                                ? 'Grant access'
                                                : section === 'files'
                                                  ? 'Upload file'
                                                  : 'Add record'}
                                        </button>
                                    )}
                                </div>
                                {saved && (
                                    <p role="status" className="bc-tag">
                                        Changes saved
                                    </p>
                                )}
                                {editing && (
                                    <section className="bc-card">
                                        <div className="bc-card-head">
                                            <h2
                                                id="bc-edit-title"
                                                tabIndex={-1}
                                            >
                                                {editing.id || editing.bundle_id
                                                    ? 'Update record'
                                                    : 'New record'}
                                            </h2>
                                            <button
                                                type="button"
                                                aria-label="Close editor"
                                                className="bc-icon"
                                                onClick={() => setEditing(null)}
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
                                                setEditing(null);
                                            }}
                                        />
                                    </section>
                                )}
                                <form className="bc-search" method="get">
                                    <label>
                                        <span className="sr-only">
                                            Search records
                                        </span>
                                        <input
                                            type="search"
                                            name="q"
                                            defaultValue={query}
                                            placeholder="Search records"
                                        />
                                    </label>
                                    {!!filters.length && (
                                        <label>
                                            <span className="sr-only">
                                                Filter by status
                                            </span>
                                            <select
                                                name="status"
                                                defaultValue={status}
                                            >
                                                <option value="">
                                                    All statuses
                                                </option>
                                                {filters.map((f) => (
                                                    <option key={f}>{f}</option>
                                                ))}
                                            </select>
                                        </label>
                                    )}
                                    <button
                                        type="submit"
                                        className="bc-icon"
                                        aria-label="Apply search and filters"
                                    >
                                        <Search size={18} />
                                    </button>
                                </form>
                                {records.data.length ? (
                                    <div className="bc-records">
                                        {records.data.map((row, i) => (
                                            <article
                                                key={String(row.id ?? i)}
                                                className="bc-card"
                                            >
                                                <dl className="bc-record">
                                                    {columns[section]?.map(
                                                        (key) => (
                                                            <div key={key}>
                                                                <dt>
                                                                    {labels[
                                                                        key
                                                                    ] ||
                                                                        key.replaceAll(
                                                                            '_',
                                                                            ' ',
                                                                        )}
                                                                </dt>
                                                                <dd>
                                                                    {cellDisplay(
                                                                        key,
                                                                        row[
                                                                            key
                                                                        ],
                                                                        money,
                                                                    )}
                                                                </dd>
                                                            </div>
                                                        ),
                                                    )}
                                                </dl>
                                                {(canCreate.includes(section) ||
                                                    [
                                                        'commissions',
                                                        'affiliates',
                                                    ].includes(section)) &&
                                                    !(
                                                        section === 'files' &&
                                                        !row.active
                                                    ) &&
                                                    !(
                                                        section ===
                                                            'commissions' &&
                                                        [
                                                            'paid',
                                                            'rejected',
                                                        ].includes(
                                                            String(row.status),
                                                        )
                                                    ) && (
                                                        <button
                                                            className="bc-link"
                                                            onClick={() =>
                                                                openEditor(row)
                                                            }
                                                        >
                                                            {section === 'files'
                                                                ? 'Replace file'
                                                                : section ===
                                                                        'commissions' ||
                                                                    section ===
                                                                        'affiliates'
                                                                  ? 'Review'
                                                                  : 'Edit record'}{' '}
                                                            <ArrowUpRight
                                                                size={16}
                                                            />
                                                        </button>
                                                    )}
                                                {section === 'jobs' && (
                                                    <ActionForm
                                                        url="/owner/manage/jobs"
                                                        submitText="Retry job"
                                                    >
                                                        <input
                                                            type="hidden"
                                                            name="uuid"
                                                            value={String(
                                                                row.uuid,
                                                            )}
                                                        />
                                                    </ActionForm>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                ) : (
                                    <section className="bc-card">
                                        <h2>No matching records</h2>
                                        <p>
                                            {query || status
                                                ? 'Change your search or filter.'
                                                : 'Records will appear here as the store is used.'}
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
