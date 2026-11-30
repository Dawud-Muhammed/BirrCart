import { PageHeader } from '@/components/store/system';
import { Link } from '@inertiajs/react';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import { ActionForm, AddisDate, Pager } from './shared';
import type { Paged } from './shared';

type Entry = {
    id: number;
    amount_minor: number;
    status: string;
    payable_at: string;
    adjustment_minor: number | null;
    created_at: string;
};
type Props = {
    canonical: string;
    program: {
        enabled: boolean;
        rate: number;
        days: number;
        payoutDays: number;
        eligible: string[];
    };
    affiliate: { code: string; status: string } | null;
    entries: Paged<Entry> | null;
    referralUrl: string | null;
};
export default function Affiliate({
    canonical,
    program,
    affiliate,
    entries,
    referralUrl,
}: Props) {
    const { t, user, money } = useStore();
    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState(false);
    const status: Record<string, string> = {
        pending: t('Pending review', 'እየተገመገመ'),
        approved: t('Approved', 'ጸድቋል'),
        paid: t('Paid', 'ተከፍሏል'),
        rejected: t('Rejected', 'ውድቅ ሆኗል'),
        suspended: t('Suspended', 'ታግዷል'),
    };
    const kinds: Record<string, string> = {
        physical: t('physical goods', 'ዕቃዎች'),
        digital: t('digital files', 'ዲጂታል ፋይሎች'),
        service: t('services', 'አገልግሎቶች'),
        bundle: t('bundles', 'ጥቅሎች'),
    };
    if (!program.enabled && !affiliate) {
        return (
            <StoreLayout title={t('Affiliate program', 'የአጋርነት ፕሮግራም')} canonical={canonical} privatePage={!!user}>
                <div className="bc-work bc-program">
                    <PageHeader title={t('Affiliate program', 'የአጋርነት ፕሮግራም')} />
                    <p>{t('Applications are currently closed.', 'በአሁኑ ወቅት ማመልከቻ አንቀበልም።')}</p>
                    <Link className="bc-text-link" href="/shop">{t('Browse the shop', 'ሱቁን ይጎብኙ')}</Link>
                </div>
            </StoreLayout>
        );
    }
    return (
        <StoreLayout
            canonical={canonical}
            privatePage={!!user}
            title={t('Affiliate Program', 'የአጋርነት ፕሮግራም')}
        >
            <div className="bc-work bc-program">
                <PageHeader title={t('Earn with BirrCart', 'ከብር ካርት ጋር ያግኙ')} description={t(
                        'Share the products you recommend. Earn a commission when a referred order is paid and completed.',
                        'የወደዷቸውን ምርቶች ያጋሩ። የጠቀሷቸው ሰዎች ክፍያና ትዕዛዝ ሲጠናቀቅ ኮሚሽን ያግኙ።',
                    )} />
                <div className="bc-program-grid">
                    <section className="bc-card">
                        <h2>{t('Your referral link', 'የእርስዎ መጋበዣ አገናኝ')}</h2>
                        {affiliate && (
                            <p className="bc-tag">{status[affiliate.status]}</p>
                        )}
                        {program.enabled && referralUrl ? (
                            <>
                                <label>
                                    {t('Personal link', 'የግል አገናኝ')}
                                    <input
                                        readOnly
                                        value={referralUrl}
                                        onFocus={(e) =>
                                            e.currentTarget.select()
                                        }
                                    />
                                </label>
                                <button
                                    className="bc-button"
                                    onClick={async () => {
                                        try {
                                            await navigator.clipboard.writeText(
                                                referralUrl,
                                            );
                                            setCopied(true);
                                            setCopyError(false);
                                        } catch {
                                            setCopyError(true);
                                        }
                                    }}
                                >
                                    {copied ? (
                                        <Check size={16} />
                                    ) : (
                                        <Copy size={16} />
                                    )}{' '}
                                    {copied
                                        ? t('Copied', 'ተቀድቷል')
                                        : t('Copy link', 'አገናኙን ቅዳ')}
                                </button>
                                {copyError && (
                                    <p role="status">
                                        {t(
                                            'Select and copy the link above.',
                                            'ከላይ ያለውን አገናኝ መርጠው ይቅዱ።',
                                        )}
                                    </p>
                                )}
                            </>
                        ) : affiliate ? (
                            <p>
                                {!program.enabled
                                    ? t('Referrals are paused. Your past earnings are listed below.', 'ለጊዜው አዲስ ደንበኛ መጋበዝ ቆሟል። ቀደም ብለው ያገኙትን ኮሚሽን ከታች ይመልከቱ።')
                                    : affiliate.status === 'pending'
                                    ? t(
                                          'Your application is with the store for review.',
                                          'ባለቤቱ ማመልከቻዎን ይገመግማል።',
                                      )
                                    : t(
                                          'Contact the store to discuss your application.',
                                          'ስለማመልከቻዎ መደብሩን ያነጋግሩ።',
                                      )}
                            </p>
                        ) : user ? (
                            <ActionForm
                                url="/affiliate-program/apply"
                                submitText={t('Apply to join', 'ለመቀላቀል ያመልክቱ')}
                            >
                                <label className="bc-check">
                                    <input
                                        type="checkbox"
                                        name="accept"
                                        required
                                        value="1"
                                    />
                                    {t(
                                        'I accept the commission and referral terms shown here.',
                                        'የኮሚሽንና የመጋበዣ ውሎችን ተቀብያለሁ።',
                                    )}
                                </label>
                            </ActionForm>
                        ) : (
                            <Link className="bc-button" href="/login">
                                {t('Sign in to apply', 'ለማመልከት ይግቡ')}
                            </Link>
                        )}
                    </section>
                    <section className="bc-card">
                        <h2>{t('Program terms', 'የፕሮግራም ውሎች')}</h2>
                        <dl className="bc-kv">
                            <dt>{t('Commission', 'ኮሚሽን')}</dt>
                            <dd>{program.rate / 100}%</dd>
                            <dt>{t('Referral window', 'የመጋበዣ ጊዜ')}</dt>
                            <dd>
                                {program.days} {t('days', 'ቀናት')}
                            </dd>
                            <dt>
                                {t(
                                    'Payout delay after completion',
                                    'ከተጠናቀቀ በኋላ ክፍያ',
                                )}
                            </dt>
                            <dd>
                                {program.payoutDays} {t('days', 'ቀናት')}
                            </dd>
                        </dl>
                        <p>
                            {t('Eligible catalog', 'ተካታች ምርቶች')} ·{' '}
                            {program.eligible.map((k) => kinds[k]).join(', ')}
                        </p>
                        <p>
                            {t(
                                'The last eligible link receives credit. Discounts reduce the eligible amount. Delivery, cancelled orders and refunds earn no commission.',
                                'የመጨረሻው ብቁ አገናኝ ኮሚሽኑን ያገኛል። ቅናሾች ብቁውን መጠን ይቀንሳሉ። ለማጓጓዣ፣ ለተሰረዙና ለተመለሱ ትዕዛዞች ኮሚሽን የለም።',
                            )}
                        </p>
                    </section>
                </div>
                {affiliate && (
                    <section className="bc-card">
                        <h2>{t('Completed referrals', 'የተጠናቀቁ ግብዣዎች')}</h2>
                        {entries?.data.length ? (
                            <>
                                <div className="bc-rows">
                                    {entries.data.map((entry) => (
                                        <div
                                            className="bc-entry"
                                            key={entry.id}
                                        >
                                            <div>
                                                <strong>
                                                    {money(entry.amount_minor)}
                                                </strong>
                                                <p>
                                                    {status[entry.status]} ·{' '}
                                                    <AddisDate
                                                        value={entry.created_at}
                                                    />
                                                </p>
                                            </div>
                                            <div>
                                                {entry.adjustment_minor ? (
                                                    <p>
                                                        {t(
                                                            'Refund adjustment',
                                                            'የተመላሽ ማስተካከያ',
                                                        )}{' '}
                                                        {money(
                                                            entry.adjustment_minor,
                                                        )}
                                                    </p>
                                                ) : (
                                                    <p>
                                                        {t(
                                                            'Payable from',
                                                            'ሊከፈል የሚችለው ከ',
                                                        )}{' '}
                                                        <AddisDate
                                                            value={
                                                                entry.payable_at
                                                            }
                                                        />
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <Pager page={entries} />
                            </>
                        ) : (
                            <p>
                                {t(
                                    'Your first completed referral will appear here.',
                                    'የመጀመሪያ የተጠናቀቀ ግብዣዎ እዚህ ይታያል።',
                                )}
                            </p>
                        )}
                    </section>
                )}
            </div>
        </StoreLayout>
    );
}
