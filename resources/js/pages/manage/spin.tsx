import { Link } from '@inertiajs/react';
import { Gift } from 'lucide-react';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import { ActionForm, AddisDate, Pager } from './shared';
import type { Paged } from './shared';

type SpinResult = {
    id: number;
    label: string;
    label_am: string;
    code: string | null;
    expires_at: string | null;
    redeemed_at: string | null;
    created_at: string;
};
interface Props {
    canonical: string;
    verifiedOnly: boolean;
    minimumAge: number;
    dailyLimit: number;
    lifetimeLimit: number;
    prizes: {
        id: number;
        name: string;
        name_am: string;
        weight: number;
        valid_days: number;
        kind: string;
    }[];
    results: Paged<SpinResult> | null;
}
export default function Spin({
    canonical,
    dailyLimit,
    lifetimeLimit,
    verifiedOnly,
    minimumAge,
    prizes,
    results,
}: Props) {
    const { t, user } = useStore();
    const latest = results?.data[0];
    return (
        <StoreLayout
            canonical={canonical}
            privatePage={!!user}
            title={t('Spin & Win', 'ያሽከርክሩና ያሸንፉ')}
        >
            <div className="bc-work bc-program">
                <p className="bc-overline">
                    {t('Store rewards', 'የመደብር ሽልማቶች')}
                </p>
                <h1>{t('Spin & Win', 'ያሽከርክሩና ያሸንፉ')}</h1>
                <p className="bc-lead">
                    {t(
                        'Take a free spin for a chance at a reward on your next BirrCart order.',
                        'በሚቀጥለው የብር Cart ትዕዛዝዎ ሽልማት ለማግኘት በነፃ ይሞክሩ።',
                    )}
                </p>
                <div className="bc-program-grid">
                    <section className="bc-card bc-spin">
                        <div aria-hidden="true" className="bc-wheel">
                            <Gift size={42} />
                        </div>
                        <h2>{t('Your free spin', 'የእርስዎ ነፃ ዕድል')}</h2>
                        <p>
                            {t('Daily limit', 'በየቀኑ የሚፈቀድ')} {dailyLimit} ·{' '}
                            {t('Account limit', 'በአካውንት የሚፈቀድ')} {lifetimeLimit}
                        </p>
                        {verifiedOnly && (
                            <p>
                                {t(
                                    'A verified email address is required.',
                                    'የተረጋገጠ የኢሜል አድራሻ ያስፈልጋል።',
                                )}
                            </p>
                        )}
                        {minimumAge > 0 && (
                            <p>
                                {t(
                                    'Minimum account age in days',
                                    'የመለያ ዝቅተኛ ዕድሜ በቀናት',
                                )}{' '}
                                · {minimumAge}
                            </p>
                        )}
                        {user ? (
                            <ActionForm
                                url="/spin-and-win"
                                submitText={t('Take a free spin', 'በነፃ ያሽከርክሩ')}
                            />
                        ) : (
                            <Link className="bc-button" href="/login">
                                {t('Sign in to spin', 'ለማሽከርከር ይግቡ')}
                            </Link>
                        )}
                        {latest && (
                            <p aria-live="polite">
                                {t('Last result', 'የመጨረሻ ውጤት')} ·{' '}
                                <strong>
                                    {t(latest.label, latest.label_am)}
                                </strong>
                            </p>
                        )}
                    </section>
                    <section className="bc-card">
                        <h2>{t('Rewards and odds', 'ሽልማቶችና ዕድሎች')}</h2>
                        <div className="bc-rows">
                            {prizes.map((p) => (
                                <div className="bc-entry" key={p.id}>
                                    <div>
                                        <strong>{t(p.name, p.name_am)}</strong>
                                        {p.kind !== 'none' && (
                                            <p>
                                                {t('Valid for', 'የሚቆየው ለ')}{' '}
                                                {p.valid_days}{' '}
                                                {t('days', 'ቀናት')}
                                            </p>
                                        )}
                                    </div>
                                    <span>{p.weight / 100}%</span>
                                </div>
                            ))}
                        </div>
                        <p>
                            {t(
                                'One account per participant. Use a reward once at checkout before its expiry. Daily limits reset at midnight in Addis Ababa.',
                                'ለአንድ ተሳታፊ አንድ መለያ። ሽልማቱን ጊዜው ከማለፉ በፊት ክፍያ ላይ አንድ ጊዜ ይጠቀሙ። የዕለት ገደቡ በአዲስ አበባ እኩለ ሌሊት ይታደሳል።',
                            )}
                        </p>
                    </section>
                </div>
                {results && (
                    <section className="bc-card">
                        <h2>{t('Your spins', 'የእርስዎ ውጤቶች')}</h2>
                        {results.data.length ? (
                            <div className="bc-rows">
                                {results.data.map((r) => (
                                    <div key={r.id} className="bc-entry">
                                        <div>
                                            <strong>
                                                {t(r.label, r.label_am)}
                                            </strong>
                                            <p>
                                                <AddisDate
                                                    value={r.created_at}
                                                />
                                            </p>
                                        </div>
                                        <div>
                                            {r.code && (
                                                <>
                                                    <code>{r.code}</code>
                                                    <p>
                                                        {r.redeemed_at
                                                            ? t(
                                                                  'Redeemed',
                                                                  'ጥቅም ላይ ውሏል',
                                                              )
                                                            : t(
                                                                  'Expires',
                                                                  'የሚያበቃው',
                                                              )}{' '}
                                                        <AddisDate
                                                            value={
                                                                r.redeemed_at ??
                                                                r.expires_at
                                                            }
                                                        />
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p>
                                {t(
                                    'Take your first spin to see your result here.',
                                    'ውጤትዎን ለማየት ለመጀመሪያ ጊዜ ያሽከርክሩ።',
                                )}
                            </p>
                        )}
                        <Pager page={results} />
                    </section>
                )}
            </div>
        </StoreLayout>
    );
}
