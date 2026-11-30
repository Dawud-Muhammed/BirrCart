import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import { StoreLayout, useStore } from '@/components/store/StoreLayout';

export default function AppLayout({ children }: PropsWithChildren) {
    const { t } = useStore();
    return (
        <StoreLayout title={t('Account settings', 'የመለያ ቅንብሮች')} privatePage>
            <div className="bc-wrap bc-account-page">
                <nav className="bc-inline-nav" aria-label={t('Account navigation', 'የመለያ ዝርዝር')}>
                    <Link href="/account">{t('My account', 'መለያዬ')}</Link>
                    <Link href="/logout" method="post" as="button">{t('Sign out', 'ውጣ')}</Link>
                </nav>
                {children}
            </div>
        </StoreLayout>
    );
}
