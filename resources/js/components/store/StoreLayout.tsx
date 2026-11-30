import { Head, Link, router, usePage } from '@inertiajs/react';
import * as Dialog from '@radix-ui/react-dialog';
import {
    Globe2,
    MapPin,
    Menu,
    Moon,
    Search,
    ShoppingBag,
    Sun,
    UserRound,
    X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useAppearance } from '@/hooks/use-appearance';

interface StoreUser {
    id: number;
    name: string;
    email: string;
    role?: string;
}
interface Shared {
    locale?: string;
    auth?: { user: StoreUser | null };
    cartCount?: number;
    spinEnabled?: boolean;
    support?: { whatsapp?: string | null; telegram?: string | null };
    staging?: boolean;
    [key: string]: unknown;
}

export function useStore() {
    const { props } = usePage<Shared>();
    const lang = props.locale === 'am' ? 'am' : 'en';
    const t = (english: string, amharic?: string | null) =>
        lang === 'am' && amharic ? amharic : english;
    const money = (minor: number) =>
        new Intl.NumberFormat(lang === 'am' ? 'am-ET' : 'en-ET', {
            minimumFractionDigits: minor % 100 ? 2 : 0,
            maximumFractionDigits: 2,
        }).format(minor / 100) +
        ' ' +
        t('ETB', 'ብር');
    return {
        t,
        lang,
        money,
        user: props.auth?.user ?? null,
        cartCount: Number(props.cartCount ?? 0),
        spinEnabled: props.spinEnabled === true,
        support: props.support ?? {},
        staging: props.staging === true,
    };
}

export function Brand() {
    return (
        <Link href="/" className="bc-brand" aria-label="BirrCart">
            <span className="bc-mark" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
            </span>
            BirrCart<span className="bc-brand-stop">.</span>
        </Link>
    );
}

export function StoreLayout({
    children,
    title,
    description,
    canonical,
    image,
    privatePage = false,
}: {
    children: ReactNode;
    title: string;
    description?: string;
    canonical?: string;
    image?: string;
    privatePage?: boolean;
}) {
    const { t, lang, user, cartCount, spinEnabled, support, staging } =
        useStore();
    const { url } = usePage();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';
    const nav = [
        ['/', t('Home', 'መነሻ')],
        ['/shop', t('Shop', 'ሱቅ')],
        ['/digital-products', t('Digital products', 'ዲጂታል ምርቶች')],
        ['/services', t('Services', 'አገልግሎቶች')],
        ['/affiliate-program', t('Affiliates', 'አጋሮች')],
    ];
    const auxiliary = [
        ['/about', t('About us', 'ስለ እኛ')],
        ['/contact', t('Contact', 'ያግኙን')],
        ['/support', t('Support', 'ድጋፍ')],
        ['/privacy', t('Privacy', 'ግላዊነት')],
    ];
    const account = user ? '/account' : '/login';
    const fullImage =
        image && canonical ? new URL(image, canonical).href : undefined;
    const msg =
        description ??
        t(
            'Shop physical goods, printable downloads and professional services in Addis Ababa. Prices in Ethiopian birr.',
            'በአዲስ አበባ ዕቃዎችን፣ ዲጂታል ምርቶችንና ሙያዊ አገልግሎቶችን በብር ይግዙ።',
        );
    const links = (entries: string[][]) =>
        entries.map(([href, label]) => (
            <Link
                key={href}
                href={href}
                aria-current={url.split('?')[0] === href ? 'page' : undefined}
            >
                {label}
            </Link>
        ));
    return (
        <div className="bc-store" lang={lang}>
            <Head title={title}>
                <meta name="description" content={msg} head-key="description" />
                <meta
                    property="og:title"
                    content={title + ' · BirrCart'}
                    head-key="og-title"
                />
                <meta
                    property="og:description"
                    content={msg}
                    head-key="og-description"
                />
                <meta property="og:type" content="website" head-key="og-type" />
                {canonical && (
                    <link
                        rel="canonical"
                        href={canonical}
                        head-key="canonical"
                    />
                )}
                {canonical && (
                    <meta
                        property="og:url"
                        content={canonical}
                        head-key="og-url"
                    />
                )}
                {fullImage && (
                    <meta
                        property="og:image"
                        content={fullImage}
                        head-key="og-image"
                    />
                )}
                {(privatePage || staging) && (
                    <meta
                        name="robots"
                        content="noindex,nofollow"
                        head-key="robots"
                    />
                )}
            </Head>
            <a className="bc-skip" href="#main-store">
                {t('Skip to content', 'ወደ ይዘቱ ይሂዱ')}
            </a>
            <header>
                <div className="bc-top">
                    <div className="bc-wrap bc-top-inner">
                        <span>
                            <MapPin size={15} />{' '}
                            {t('Addis Ababa, Ethiopia', 'አዲስ አበባ፣ ኢትዮጵያ')}{' '}
                            <span className="bc-top-divider">/</span>{' '}
                            {t('ETB', 'ብር')}
                        </span>
                        <div className="bc-tools">
                            <button
                                lang={lang === 'en' ? 'am' : 'en'}
                                onClick={() =>
                                    router.post(
                                        '/language/' +
                                            (lang === 'en' ? 'am' : 'en'),
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                <Globe2 size={15} />
                                {lang === 'en' ? 'አማርኛ' : 'English'}
                            </button>
                            <button
                                className="bc-theme"
                                aria-label={t(
                                    'Switch color theme',
                                    'ገጽታውን ይቀይሩ',
                                )}
                                onClick={() =>
                                    updateAppearance(isDark ? 'light' : 'dark')
                                }
                            >
                                {isDark ? (
                                    <Sun size={16} />
                                ) : (
                                    <Moon size={16} />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
                <div className="bc-header bc-wrap">
                    <Brand />
                    <nav
                        className="bc-desktop-nav"
                        aria-label={t('Main navigation', 'ዋና ዝርዝር')}
                    >
                        {links(nav)}
                    </nav>
                    <div className="bc-header-actions">
                        <Link
                            className="bc-icon"
                            href="/search"
                            aria-label={t('Search', 'ይፈልጉ')}
                        >
                            <Search />
                        </Link>
                        <Link
                            className="bc-icon bc-account-icon"
                            href={account}
                            aria-label={t('Account', 'መለያ')}
                        >
                            <UserRound />
                        </Link>
                        <Link
                            className="bc-bag"
                            href="/cart"
                            aria-label={
                                t('Cart', 'ጋሪ') + ' (' + cartCount + ')'
                            }
                        >
                            <ShoppingBag size={18} />
                            <span className="bc-bag-word">
                                {t('Cart', 'ጋሪ')}
                            </span>
                            <b>{cartCount}</b>
                        </Link>
                        <Dialog.Root>
                            <Dialog.Trigger
                                className="bc-icon bc-menu"
                                aria-label={t('Open menu', 'ዝርዝር ክፈት')}
                            >
                                <Menu />
                            </Dialog.Trigger>
                            <Dialog.Portal>
                                <Dialog.Overlay className="bc-overlay" />
                                <Dialog.Content
                                    className="bc-drawer"
                                    aria-describedby={undefined}
                                >
                                    <div className="bc-drawer-head">
                                        <Dialog.Title>
                                            {t('Menu', 'ዝርዝር')}
                                        </Dialog.Title>
                                        <Dialog.Close
                                            className="bc-icon"
                                            aria-label={t(
                                                'Close menu',
                                                'ዝርዝር ዝጋ',
                                            )}
                                        >
                                            <X />
                                        </Dialog.Close>
                                    </div>
                                    <nav
                                        aria-label={t(
                                            'Mobile navigation',
                                            'የስልክ ዝርዝር',
                                        )}
                                    >
                                        {[
                                            ...nav,
                                            ...(spinEnabled
                                                ? [
                                                      [
                                                          '/spin-and-win',
                                                          t(
                                                              'Spin & Win',
                                                              'አሽከርክርና አሸንፍ',
                                                          ),
                                                      ],
                                                  ]
                                                : []),
                                            [account, t('My account', 'መለያዬ')],
                                            ...auxiliary,
                                        ].map(([href, label]) => (
                                            <Dialog.Close key={href} asChild>
                                                <Link href={href}>{label}</Link>
                                            </Dialog.Close>
                                        ))}
                                    </nav>
                                </Dialog.Content>
                            </Dialog.Portal>
                        </Dialog.Root>
                    </div>
                </div>
            </header>
            <main id="main-store" tabIndex={-1}>
                {children}
            </main>
            <footer className="bc-footer">
                <div className="bc-wrap bc-footer-main">
                    <div>
                        <Brand />
                        <p>
                            {t(
                                'A store for work and everyday life in Addis Ababa.',
                                'በአዲስ አበባ ለሥራና ለዕለት ተዕለት ኑሮ የሚሆን ሱቅ።',
                            )}
                        </p>
                    </div>
                    <div>
                        <h2>{t('Explore', 'ይጎብኙ')}</h2>
                        {links(nav.slice(1))}
                        {spinEnabled && (
                            <Link href="/spin-and-win">
                                {t('Spin & Win', 'አሽከርክርና አሸንፍ')}
                            </Link>
                        )}
                    </div>
                    <div>
                        <h2>{t('BirrCart', 'ብር ካርት')}</h2>
                        {links(auxiliary)}
                        {support.whatsapp && (
                            <a href={support.whatsapp}>WhatsApp</a>
                        )}
                        {support.telegram && (
                            <a href={support.telegram}>Telegram</a>
                        )}
                    </div>
                </div>
                {staging && (
                    <div className="bc-wrap bc-demo">
                        {t(
                            'Demo store · Sample catalog and prices',
                            'የሙከራ ሱቅ · የናሙና ምርቶችና ዋጋዎች',
                        )}
                    </div>
                )}
            </footer>
        </div>
    );
}
