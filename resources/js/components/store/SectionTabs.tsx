import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';

export function SectionTabs({ label, items }: {
    label: string;
    items: { label: string; href: ComponentProps<typeof Link>['href']; active: boolean }[];
}) {
    return <nav className="bc-inline-nav" aria-label={label}>
        {items.map(item => <Link key={item.label} href={item.href} aria-current={item.active ? 'page' : undefined}>{item.label}</Link>)}
    </nav>;
}
