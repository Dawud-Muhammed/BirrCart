import { SectionTabs } from '@/components/store/SectionTabs';
import type { PropsWithChildren } from 'react';
import { useAccountText } from '@/locales/account';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { edit as appearance } from '@/routes/appearance';
import { edit as profile } from '@/routes/profile';
import { edit as security } from '@/routes/security';

export default function SettingsLayout({ children }: PropsWithChildren) {
    const msg = useAccountText();
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const sections = [
        { label: 'Profile', href: profile() }, { label: 'Security', href: security() }, { label: 'Appearance', href: appearance() },
    ];
    return <div className="bc-settings">
        <div className="bc-settings-nav">
            <h2>{msg('Settings')}</h2>
            <p>{msg('Manage your profile and account settings')}</p>
            <SectionTabs label={msg('Settings')} items={sections.map(({ label, href }) => ({
                label: msg(label), href, active: isCurrentOrParentUrl(href),
            }))} />
        </div>
        <div className="bc-settings-body">{children}</div>
    </div>;
}
