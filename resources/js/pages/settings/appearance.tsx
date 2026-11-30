import { useAccountText } from '@/locales/account';
import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';

import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    const msg = useAccountText();
    return (
        <>
            <Head title={msg("Appearance settings")} />

            <h1 className="bc-settings-title">{msg("Appearance settings")}</h1>

            <div className="space-y-6">
                <p>{msg("Update the appearance settings for your account")}</p>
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
