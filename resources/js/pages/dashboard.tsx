import { Link } from '@inertiajs/react';
import { StoreLayout, useStore } from '@/components/store/StoreLayout';
import { Status, localTime } from '@/components/commerce/Workspace';

type Summary = {reference:string;status:string;payment_status:string;total_minor:number;created_at:string};
type Props = {orders:{data:Summary[];prev_page_url:string|null;next_page_url:string|null};updates:{reference:string;event:string;created_at:string}[]};
export default function Dashboard({orders,updates}:Props) {
    const {user,t,money,lang}=useStore();
    return <StoreLayout title={t('My account','መለያዬ')} privatePage><div className="bc-wrap py-10">
        <h1 className="mb-3 text-3xl font-semibold">{user?.name}</h1><nav className="mb-8 flex flex-wrap gap-4 underline">
        <Link href="/settings/profile">{t('Manage profile','መገለጫ ያስተካክሉ')}</Link><Link href="/affiliate-program">{t('Affiliate program','የአጋርነት ፕሮግራም')}</Link>
        {user?.role==='owner'&&<Link href="/owner">{t('Owner dashboard','የባለቤት ገጽ')}</Link>}
        {user?.role==='delivery'&&<Link href="/delivery">{t('My deliveries','የእኔ ማድረሻዎች')}</Link>}
        <Link href="/logout" method="post" as="button">{t('Sign out','ውጣ')}</Link></nav>
        <h2 className="text-2xl">{t('Orders and downloads','ትዕዛዞችና ውርዶች')}</h2>
        {orders.data.length===0&&<div className="my-4"><p>{t('Your first order will appear here.','የመጀመሪያ ትዕዛዝዎ እዚህ ይታያል።')}</p><Link href="/shop" className="underline">{t('Browse the shop','ሱቁን ይጎብኙ')}</Link></div>}
        {orders.data.map(o=><Link key={o.reference} href={'/orders/'+o.reference} className="my-3 flex flex-wrap items-center justify-between gap-3 rounded border p-4">
            <span><b>{o.reference}</b><br/>{localTime(o.created_at,lang)}</span><Status value={o.status}/><span>{money(o.total_minor)}</span></Link>)}
        <nav className="flex gap-4 underline">{orders.prev_page_url&&<Link href={orders.prev_page_url}>{t('Previous','ቀዳሚ')}</Link>}{orders.next_page_url&&<Link href={orders.next_page_url}>{t('Next','ቀጣይ')}</Link>}</nav>
        {updates.length>0&&<section className="mt-8"><h2 className="text-2xl">{t('Order updates','የትዕዛዝ ማሳወቂያዎች')}</h2><ul>{updates.map((u,i)=><li key={i} className="my-3"><Link className="underline" href={'/orders/'+u.reference}>{u.reference}</Link> · <Status value={u.event}/></li>)}</ul></section>}
    </div></StoreLayout>;
}
