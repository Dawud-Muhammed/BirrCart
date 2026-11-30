import { Link, router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useStore } from '../../components/store/StoreLayout';
import './workspace.css';

export interface Paged<T> {
    data: T[];
    current_page: number;
    last_page: number;
    next_page_url: string | null;
    prev_page_url: string | null;
    total: number;
}
export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;

export function Pager({ page }: { page: Omit<Paged<unknown>, 'data'> }) {
    const { t } = useStore();
    if (page.last_page < 2) return null;
    return (
        <nav className="bc-pager" aria-label={t('Result pages', 'የውጤት ገጾች')}>
            {page.prev_page_url && (
                <Link href={page.prev_page_url}>
                    <ArrowLeft size={16} />
                    {t('Previous', 'ወደኋላ')}
                </Link>
            )}
            <span>
                {page.current_page} / {page.last_page}
            </span>
            {page.next_page_url && (
                <Link href={page.next_page_url}>
                    {t('Next', 'ቀጣይ')}
                    <ArrowRight size={16} />
                </Link>
            )}
        </nav>
    );
}

export function AddisDate({ value }: { value: string | null }) {
    const { lang } = useStore();
    if (!value) return <span>—</span>;
    const iso = value.includes('T') ? value : value.replace(' ', 'T');
    const parsed = new Date(
        /[Zz]|[+-]\d\d(?::?\d\d)?$/.test(iso)
            ? iso.replace(/([+-]\d\d)$/, '$1:00')
            : iso + 'Z',
    );
    if (Number.isNaN(parsed.valueOf())) return <span>{value}</span>;
    return (
        <time dateTime={parsed.toISOString()}>
            {new Intl.DateTimeFormat(
                lang === 'am' ? 'am-ET-u-ca-gregory' : 'en-GB',
                {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone: 'Africa/Addis_Ababa',
                },
            ).format(parsed)}
        </time>
    );
}

export function ActionForm({
    url,
    children,
    submitText,
    onSaved,
    transform,
}: {
    url: string;
    children?: ReactNode;
    submitText: string;
    onSaved?: () => void;
    transform?: (form: FormData) => void;
}) {
    const { t } = useStore();
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saved, setSaved] = useState(false);
    const post = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (busy) return;
        const data = new FormData(event.currentTarget);
        transform?.(data);
        setBusy(true);
        setSaved(false);
        setErrors({});
        router.post(url, data, {
            preserveScroll: true,
            onSuccess: () => {
                setSaved(true);
                onSaved?.();
            },
            onError: setErrors,
            onFinish: () => setBusy(false),
        });
    };
    return (
        <form
            className="bc-fields"
            onSubmit={post}
            onChange={() => {
                setSaved(false);
            }}
        >
            {children}
            {Object.keys(errors).length > 0 && (
                <ul className="bc-errors" role="alert">
                    {Object.entries(errors).map(([key, msg]) => (
                        <li key={key}>{msg}</li>
                    ))}
                </ul>
            )}
            <div className="bc-form-actions">
                <button className="bc-button" disabled={busy}>
                    {busy ? t('Saving…', 'በማስቀመጥ ላይ…') : submitText}
                </button>
                <span role="status">{saved && t('Saved', 'ተቀምጧል')}</span>
            </div>
        </form>
    );
}
