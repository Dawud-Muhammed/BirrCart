import { useAccountText } from '@/locales/account';
import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';

export default function AppLayout({ children }: PropsWithChildren) {
    const msg = useAccountText();
    return <div className="min-h-svh bg-background text-foreground">
        <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 border-b px-5 py-5">
            <Link href="/" className="text-2xl font-semibold">ብር Cart</Link>
            <nav className="flex flex-wrap gap-4 text-sm"><Link href="/account">{msg("Account")}</Link><Link href="/settings/profile">{msg("Settings")}</Link><Link href="/logout" method="post" as="button">{msg("Sign out")}</Link></nav>
        </header>
        <main className="mx-auto max-w-5xl px-5 py-6">{children}</main>
    </div>;
}
