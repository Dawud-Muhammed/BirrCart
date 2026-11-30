import { StoreLayout, useStore } from '@/components/store/StoreLayout';
import { PageHeader } from '@/components/store/system';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    const { t } = useStore();
    const pageTitle = title || t('Account', 'መለያ');
    return (
        <StoreLayout title={pageTitle} privatePage>
            <div className="bc-wrap bc-account-page">
                <div className="bc-identity">
                    <PageHeader title={pageTitle} description={description} />
                    {children}
                </div>
            </div>
        </StoreLayout>
    );
}
