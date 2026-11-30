import { Form, Link } from '@inertiajs/react';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { StoreLayout, useStore } from '@/components/store/StoreLayout';
import { EventLabel, PageHeader, SectionHeader, StatusPill, formatAddis } from '@/components/store/system';
import './workspace.css';

export function Workspace({
    title, back, backLabel, children,
}: {
    title: string;
    back?: string;
    backLabel?: string;
    children: ReactNode;
}) {
    return (
        <StoreLayout title={title} privatePage>
            <div className="bc-wrap ops-workspace">
                {back && (
                    <Link href={back} className="ops-back">
                        <ChevronLeft aria-hidden="true" />{backLabel}
                    </Link>
                )}
                <PageHeader title={title} />
                {children}
            </div>
        </StoreLayout>
    );
}

export function Panel({ title, children, variant }: { title: string; children: ReactNode; variant?: 'highlight' }) {
    return (
        <section className="ops-panel" data-variant={variant}>
            <SectionHeader title={title} />
            {children}
        </section>
    );
}

export function Mutation({ action, label, children }: { action: string; label: string; children?: ReactNode }) {
    const { t, validationText } = useStore();
    return (
        <Form action={action} method="post" options={{ preserveScroll: true }} className="ops-form bc-fields">
            {({ processing, errors, recentlySuccessful }) => (
                <>
                    {children}
                    {Object.keys(errors).length > 0 && <div className="bc-error" role="alert">{Object.values(errors).map(validationText).join(' ')}</div>}
                    <div className="ops-controls">
                        <button className="bc-button" disabled={processing} type="submit">
                            {processing ? t('Saving…', 'በመመዝገብ ላይ…') : label}
                        </button>
                        <span role="status">{recentlySuccessful && t('Saved', 'ተመዝግቧል')}</span>
                    </div>
                </>
            )}
        </Form>
    );
}

export { EventLabel as EventName, StatusPill as Status, formatAddis as localTime };
