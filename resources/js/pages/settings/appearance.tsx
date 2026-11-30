import { useAccountText } from '@/locales/account';
import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    const msg = useAccountText();
    return (
        <>
            <Head title={msg("Appearance settings")} />

            <h1 className="sr-only">{msg("Appearance settings")}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={msg("Appearance settings")}
                    description={msg("Update the appearance settings for your account")}
                />
                <AppearanceTabs />
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
