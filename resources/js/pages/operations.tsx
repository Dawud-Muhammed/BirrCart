import { Link } from '@inertiajs/react';
import { StoreLayout } from '@/components/store/StoreLayout';

type Metrics = {started:number;placed:number;verified:number;delay:number|null;downloadFailures:number;delivered:number;failedJobs:number};
export default function Operations({metrics:m}:{metrics:Metrics}) {
    return <StoreLayout title="Store operations" privatePage><section className="bc-wrap py-10">
        <Link href="/owner" className="underline">Owner dashboard</Link>
        <h1 className="my-4 text-3xl">Store operations</h1><p>Activity over the past 30 days</p>
        <dl className="my-6 grid gap-3 sm:grid-cols-2">{[
            ['Checkout sessions started',m.started],['Sessions with a submitted order',m.placed],['Checkout completion',m.started?Math.round(100*m.placed/m.started)+'%':'—'],['Payments verified',m.verified],['Average confirmation delay',m.delay===null?'—':m.delay+' seconds'],['File retrieval failures',m.downloadFailures],['Deliveries completed',m.delivered],['Current failed queue jobs',m.failedJobs],
        ].map(([label,value])=><div className="rounded border p-4" key={label}><dt>{label}</dt><dd className="mt-2 text-2xl">{value}</dd></div>)}</dl>
        <Link href="/owner/manage/jobs" className="underline">Inspect failed operations</Link>
    </section></StoreLayout>;
}
