import { Link } from "@inertiajs/react";
import { Workspace } from "@/components/commerce/Workspace";
import { useStore } from "@/components/store/StoreLayout";
import "./manage/workspace.css";

interface Metrics {
    started: number;
    placed: number;
    verified: number;
    delay: number | null;
    downloadFailures: number;
    delivered: number;
    failedJobs: number;
}

export default function Operations({ metrics }: { metrics: Metrics }) {
    const { t } = useStore();
    const figures = [
        [t("Checkout sessions started", "የተጀመሩ የግዢ ሂደቶች"), metrics.started],
        [t("Sessions with a submitted order", "ትዕዛዝ የተላከባቸው ግዢዎች"), metrics.placed],
        [
            t("Checkout completion", "የተጠናቀቁ ግዢዎች መጠን"),
            metrics.started ? Math.round((100 * metrics.placed) / metrics.started) + "%" : "—",
        ],
        [t("Payments verified", "የተረጋገጡ ክፍያዎች"), metrics.verified],
        [
            t("Average confirmation delay", "አማካይ የማረጋገጫ ጊዜ"),
            metrics.delay === null ? "—" : metrics.delay + " " + t("seconds", "ሰከንድ"),
        ],
        [t("File retrieval failures", "ያልተሳኩ የፋይል ማውረዶች"), metrics.downloadFailures],
        [t("Deliveries completed", "የተጠናቀቁ ማድረሻዎች"), metrics.delivered],
        [t("Current failed queue jobs", "አሁን ያሉ ያልተሳኩ ሥራዎች"), metrics.failedJobs],
    ];
    return (
        <Workspace
            title={t("Store operations", "የሱቁ ሥራዎች")}
            back="/owner"
            backLabel={t("Owner dashboard", "የባለቤት መቆጣጠሪያ")}
        >
            <p className="bc-lead">
                {t("Activity over the past 30 days", "ባለፉት 30 ቀናት የተመዘገበ እንቅስቃሴ")}
            </p>
            <dl className="bc-stats">
                {figures.map(([label, value]) => (
                    <div className="bc-stat" key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            <Link href="/owner/manage/jobs" className="bc-text-link">
                {t("Inspect failed operations", "ያልተሳኩ ሥራዎችን ይመልከቱ")}
            </Link>
        </Workspace>
    );
}
