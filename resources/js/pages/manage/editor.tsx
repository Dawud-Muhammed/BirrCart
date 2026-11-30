import { ActionForm } from './shared';
import type { Cell, Row } from './shared';

export interface Option {
    id: number;
    name: string;
    kind: string;
}
interface Field {
    key: string;
    label: string;
    type?:
        | 'text'
        | 'long'
        | 'number'
        | 'money'
        | 'date'
        | 'check'
        | 'select'
        | 'file'
        | 'url';
    choices?: { key: string; label: string }[];
    optional?: boolean;
    initial?: string;
}
const fields = (items: string[]) =>
    items.map((key) => ({ key, label: key.replaceAll('_', ' ') }));
const choice = (key: string, label: string, choices: string[]): Field => ({
    key,
    label,
    type: 'select',
    choices: fields(choices),
});
const text = (key: string, label: string, optional = false): Field => ({
    key,
    label,
    optional,
});
const num = (key: string, label: string, initial = '0'): Field => ({
    key,
    label,
    type: 'number',
    initial,
});
const active: Field = { key: 'active', label: 'Active', type: 'check' };
const amount = (key: string, label: string): Field => ({
    key,
    label: label + ' (ETB)',
    type: 'money',
});
const date = (key: string, label: string, optional = false): Field => ({
    key,
    label: label + ' (Addis Ababa)',
    type: 'date',
    optional,
});
const names = [
    text('name', 'Name in English'),
    text('name_am', 'Name in Amharic'),
];
const product = (
    options: Option[],
    label = 'Product',
    key = 'product_id',
    optional = false,
): Field => ({
    key,
    label,
    optional,
    type: 'select',
    choices: options.map((o) => ({ key: String(o.id), label: o.name })),
});

function catalogFields(
    section: string,
    options: Option[],
    previous: Row,
): Field[] {
    switch (section) {
        case 'products':
            return [
                ...names,
                text('slug', 'URL slug'),
                choice('kind', 'Type', [
                    'physical',
                    'digital',
                    'service',
                    'bundle',
                ]),
                text('category', 'Category'),
                amount('price_minor', 'Regular price'),
                num('stock', 'Available physical units'),
                {
                    key: 'description',
                    label: 'Description in English',
                    type: 'long',
                    optional: true,
                },
                {
                    key: 'description_am',
                    label: 'Description in Amharic',
                    type: 'long',
                    optional: true,
                },
                text('image', 'Image URL or /images/ path', true),
                active,
                ...[
                    'format',
                    'benefits',
                    'deliverables',
                    'turnaround',
                    'revisions',
                    'requirements',
                ].flatMap((key) => [
                    text(key, key + ' in English', true),
                    text(key + '_am', key + ' in Amharic', true),
                ]),
            ];
        case 'bundles':
            return [
                product(
                    options.filter((o) => o.kind === 'bundle'),
                    'Bundle',
                    'bundle_id',
                ),
                product(
                    options.filter((o) => o.kind !== 'bundle'),
                    'Included product',
                ),
                num('quantity', 'Quantity (0 removes this item)', '1'),
            ];
        case 'promotions':
            return [
                text('name', 'Deal name'),
                product(options),
                amount('price_minor', 'Deal price'),
                date('starts_at', 'Starts'),
                date('ends_at', 'Ends'),
                active,
            ];
        case 'zones':
            return [...names, amount('fee_minor', 'Delivery fee'), active];
        case 'homepage':
            return [
                choice('slot', 'Placement', [
                    'banner',
                    'weekly_pack',
                    'featured',
                    'recommended',
                    'review',
                ]),
                product(options, 'Linked product', 'product_id', true),
                text('title', 'Heading in English'),
                text('title_am', 'Heading in Amharic'),
                text('body', 'Description in English', true),
                text('body_am', 'Description in Amharic', true),
                date('starts_at', 'Starts', true),
                date('ends_at', 'Ends', true),
                num('position', 'Display order'),
                active,
            ];
        case 'files':
            return [
                product(options, 'Digital product'),
                text('name', 'Download filename including extension'),
                {
                    key: 'file',
                    label: 'Private file (up to 4 MiB)',
                    type: 'file',
                },
            ];
        case 'prizes':
            return [
                ...names,
                choice('kind', 'Reward type', [
                    'discount',
                    'product_offer',
                    'none',
                ]),
                num('weight', 'Probability in basis points (100 = 1%)', '1000'),
                { ...amount('value_minor', 'Discount'), optional: true },
                product(
                    options,
                    'Eligible product for product offers',
                    'product_id',
                    true,
                ),
                num('valid_days', 'Valid days', '7'),
                active,
            ];
        case 'staff':
            return [
                text('email', 'Verified account email'),
                choice(
                    'decision',
                    'Action',
                    previous.id ? ['revoke', 'grant'] : ['grant', 'revoke'],
                ),
            ];
        case 'affiliates':
            return [
                choice('decision', 'Application decision', [
                    'approved',
                    'rejected',
                    'suspended',
                ]),
            ];
        case 'commissions':
            return [
                choice(
                    'decision',
                    'Commission action',
                    previous.status === 'approved'
                        ? ['paid', 'rejected']
                        : ['approved', 'rejected'],
                ),
                text(
                    'reference',
                    'Transfer reference for a paid commission',
                    true,
                ),
            ];
        default:
            return [];
    }
}

function dateValue(value: string) {
    if (!value) return '';
    const iso = value.includes('T') ? value : value.replace(' ', 'T');
    const normalized = iso.replace(/([+-]\d\d)$/, '$1:00');
    const d = new Date(
        /[Zz]|[+-]\d\d:\d\d$/.test(normalized) ? normalized : normalized + 'Z',
    );
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() + 3 * 3600000).toISOString().slice(0, 16);
}
function inputFor(f: Field, v: Cell | undefined) {
    const fallback = v ?? f.initial ?? '';
    const common = {
        name: f.key,
        required: !f.optional,
        defaultValue: String(fallback),
    };
    if (f.type === 'check')
        return (
            <label key={f.key} className="bc-check">
                <input type="hidden" name={f.key} value="0" />
                <input
                    name={f.key}
                    type="checkbox"
                    value="1"
                    defaultChecked={!!v}
                />
                {f.label}
            </label>
        );
    let input;
    if (f.type === 'select')
        input = (
            <select {...common}>
                {f.optional && <option value="">None</option>}
                {f.choices?.map((o) => (
                    <option key={o.key} value={o.key}>
                        {o.label}
                    </option>
                ))}
            </select>
        );
    else if (f.type === 'long') input = <textarea {...common} rows={3} />;
    else if (f.type === 'date')
        input = (
            <input
                {...common}
                type="datetime-local"
                defaultValue={dateValue(String(fallback))}
            />
        );
    else if (f.type === 'money')
        input = (
            <input
                {...common}
                type="text"
                inputMode="decimal"
                pattern="[0-9]+([.][0-9]{1,2})?"
                placeholder="0.00"
                defaultValue={v == null ? '' : (Number(v) / 100).toFixed(2)}
            />
        );
    else if (f.type === 'file')
        input = (
            <input
                name={f.key}
                required
                type="file"
                accept=".pdf,.zip,.txt,.csv,.png,.jpg,.jpeg,.webp"
            />
        );
    else
        input = (
            <input
                {...common}
                type={
                    f.type === 'number'
                        ? 'number'
                        : f.key === 'email'
                          ? 'email'
                          : 'text'
                }
                min={f.type === 'number' ? 0 : undefined}
            />
        );
    return (
        <label key={f.key}>
            {f.label}
            {input}
        </label>
    );
}

export function Editor({
    section,
    row = {},
    options,
    onSaved,
}: {
    section: string;
    row?: Row;
    options: Option[];
    onSaved: () => void;
}) {
    const values = {
        ...row,
        ...(row.details
            ? typeof row.details === 'string'
                ? JSON.parse(row.details)
                : row.details
            : {}),
    };
    const specs = catalogFields(section, options, row);
    return (
        <ActionForm
            url={'/owner/manage/' + section}
            onSaved={onSaved}
            submitText={
                section === 'files' ? 'Save private file' : 'Save changes'
            }
            transform={(form) => {
                for (const f of specs.filter((f) => f.type === 'money')) {
                    const amount = form.get(f.key);
                    const val = typeof amount === 'string' ? amount.trim() : '';
                    if (val) {
                        const [whole, part = ''] = val.split('.');
                        form.set(
                            f.key,
                            String(Number(whole + part.padEnd(2, '0'))),
                        );
                    }
                }
            }}
        >
            {row.id && <input type="hidden" name="id" value={String(row.id)} />}
            {row.version && (
                <input
                    type="hidden"
                    name="version"
                    value={String(row.version)}
                />
            )}
            {section === 'files' && row.id && (
                <input type="hidden" name="replace_id" value={String(row.id)} />
            )}
            {section === 'files' && (
                <p>
                    PDF, ZIP, TXT, CSV, PNG, JPG and WebP. Replacing a file
                    keeps previous buyers’ purchased version available.
                </p>
            )}
            {section === 'prizes' && (
                <p>
                    Saving a prize pauses public spins until the owner reviews
                    the new rewards and enables access again.
                </p>
            )}
            <div className="bc-field-grid">
                {specs.map((f) => inputFor(f, values[f.key]))}
            </div>
        </ActionForm>
    );
}
export interface Settings {
    version: string;
    whatsapp_url: string | null;
    telegram_url: string | null;
    affiliate_enabled: boolean;
    commission_bps: number;
    referral_days: number;
    payout_days: number;
    eligible_kinds: string[];
    spin_enabled: boolean;
    rules_approved_at: string | null;
    rewards_approved_at: string | null;
    verified_only: boolean;
    minimum_account_days: number;
    daily_limit: number;
    lifetime_limit: number;
}
export function SettingsForm({
    settings: s,
    prizeWeight,
}: {
    settings: Settings;
    prizeWeight: number;
}) {
    return (
        <ActionForm
            url="/owner/manage/settings"
            submitText="Save store settings"
        >
            <input type="hidden" name="version" value={s.version} />
            <h2>Support contacts</h2>
            <div className="bc-field-grid">
                {inputFor(
                    text(
                        'whatsapp_url',
                        'WhatsApp link (https://wa.me/…)',
                        true,
                    ),
                    s.whatsapp_url,
                )}
                {inputFor(
                    text(
                        'telegram_url',
                        'Telegram link (https://t.me/…)',
                        true,
                    ),
                    s.telegram_url,
                )}
            </div>
            <h2>Affiliate terms</h2>
            <div className="bc-field-grid">
                {inputFor(
                    {
                        ...active,
                        key: 'affiliate_enabled',
                        label: 'Accept applications and referrals',
                    },
                    s.affiliate_enabled,
                )}
                {inputFor(
                    num('commission_bps', 'Commission basis points (500 = 5%)'),
                    s.commission_bps,
                )}
                {inputFor(
                    num('referral_days', 'Referral duration in days'),
                    s.referral_days,
                )}
                {inputFor(
                    num('payout_days', 'Days before payout'),
                    s.payout_days,
                )}
            </div>
            <fieldset className="bc-check-group">
                <legend>Eligible product types</legend>
                {['physical', 'digital', 'service', 'bundle'].map((k) => (
                    <label className="bc-check" key={k}>
                        <input
                            type="checkbox"
                            name="eligible_kinds[]"
                            value={k}
                            defaultChecked={s.eligible_kinds.includes(k)}
                        />
                        {k}
                    </label>
                ))}
            </fieldset>
            <h2>Spin &amp; Win approvals</h2>
            <p>
                Active prize probability totals {prizeWeight / 100}%. Public
                access requires a total of 100% and both owner approvals.
            </p>
            <div className="bc-field-grid">
                {inputFor(
                    num('daily_limit', 'Spins per account per Addis Ababa day'),
                    s.daily_limit,
                )}
                {inputFor(
                    num('lifetime_limit', 'Lifetime spins per account'),
                    s.lifetime_limit,
                )}
                {inputFor(
                    num('minimum_account_days', 'Minimum account age in days'),
                    s.minimum_account_days,
                )}
                {inputFor(
                    {
                        ...active,
                        key: 'verified_only',
                        label: 'Require a verified email address',
                    },
                    s.verified_only,
                )}
            </div>
            {inputFor(
                {
                    ...active,
                    key: 'rules_approved',
                    label: 'I reviewed applicable Ethiopian promotion and consumer-protection rules.',
                },
                !!s.rules_approved_at,
            )}
            {inputFor(
                {
                    ...active,
                    key: 'rewards_approved',
                    label: 'I approve the current non-cash rewards, odds and eligibility.',
                },
                !!s.rewards_approved_at,
            )}
            {inputFor(
                {
                    ...active,
                    key: 'spin_enabled',
                    label: 'Enable public Spin & Win',
                },
                s.spin_enabled,
            )}
        </ActionForm>
    );
}
