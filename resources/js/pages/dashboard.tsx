import { Link } from '@inertiajs/react';
import { StoreLayout, useStore } from '@/components/store/StoreLayout';
import { EmptyState, EventLabel, formatAddis, PageHeader, Price, SectionHeader, StatusPill, Timeline } from '@/components/store/system';

type Summary = { reference: string; status: string; payment_status: string; total_minor: number; created_at: string };
type Props = {
    hasAffiliateAccount: boolean;
    orders: { data: Summary[]; prev_page_url: string | null; next_page_url: string | null };
    updates: { reference: string; event: string; created_at: string }[];
};

export default function Dashboard({ orders, updates, hasAffiliateAccount }: Props) {
    const { user, t, lang, affiliateEnabled } = useStore();
    return <StoreLayout title={t('My account', 'መለያዬ')} privatePage>
        <div className="bc-wrap bc-account-page">
            <PageHeader title={user?.name} />
            <nav className="bc-inline-nav" aria-label={t('Account navigation', 'የመለያ ዝርዝር')}>
                <Link href="/settings/profile">{t('Manage profile', 'መገለጫ ያስተካክሉ')}</Link>
                {(affiliateEnabled || hasAffiliateAccount) && <Link href="/affiliate-program">{t('Affiliate program', 'የአጋርነት ፕሮግራም')}</Link>}
                {user?.role === 'owner' && <Link href="/owner">{t('Owner dashboard', 'የባለቤት ገጽ')}</Link>}
                {user?.role === 'delivery' && <Link href="/delivery">{t('My deliveries', 'የእኔ ማድረሻዎች')}</Link>}
                <Link href="/logout" method="post" as="button">{t('Sign out', 'ውጣ')}</Link>
            </nav>
            <section className="bc-account-orders">
                <SectionHeader title={t('Orders and downloads', 'ትዕዛዞችና ውርዶች')} />
                {!orders.data.length && <EmptyState action={<Link className="bc-button" href="/shop">{t('Browse the shop', 'ሱቁን ይጎብኙ')}</Link>}>
                    {t('Your first order will appear here.', 'የመጀመሪያ ትዕዛዝዎ እዚህ ይታያል።')}
                </EmptyState>}
                {orders.data.map(order => <Link key={order.reference} href={'/orders/' + order.reference} className="bc-account-order">
                    <span><b>{order.reference}</b><time dateTime={order.created_at}>{formatAddis(order.created_at, lang)}</time></span>
                    <StatusPill value={order.status} /><strong><Price minor={order.total_minor} /></strong>
                </Link>)}
                {(orders.prev_page_url || orders.next_page_url) && <nav className="bc-inline-nav" aria-label={t('Order pages', 'የትዕዛዝ ገጾች')}>
                    {orders.prev_page_url && <Link href={orders.prev_page_url}>{t('Previous', 'ቀዳሚ')}</Link>}
                    {orders.next_page_url && <Link href={orders.next_page_url}>{t('Next', 'ቀጣይ')}</Link>}
                </nav>}
            </section>
            {updates.length > 0 && <section className="bc-account-updates">
                <SectionHeader title={t('Order updates', 'የትዕዛዝ ማሳወቂያዎች')} />
                <Timeline>{updates.map((update, i) => <li key={i}>
                    <Link href={'/orders/' + update.reference}>{update.reference}</Link>{' '}<EventLabel value={update.event} />
                    <time dateTime={update.created_at}>{formatAddis(update.created_at, lang)}</time>
                </li>)}</Timeline>
            </section>}
        </div>
    </StoreLayout>;
}
