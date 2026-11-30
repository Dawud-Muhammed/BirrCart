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
import { useEffect, type ReactNode } from 'react';
import { formatMoney } from './format';
import { CartCount } from './CartCount';
import { useAppearance } from '@/hooks/use-appearance';
import { useValidationText } from '@/locales/validation';

interface StoreUser {
    id: number;
    name: string;
    email: string;
    role?: string;
}
interface Shared {
    locale?: string;
    csrfToken?: string;
    auth?: { user: StoreUser | null };
    cartCount?: number;
    spinEnabled?: boolean;
    affiliateEnabled?: boolean;
    support?: { whatsapp?: string | null; telegram?: string | null };
    staging?: boolean;
    [key: string]: unknown;
}

export function useStore() {
    const { props } = usePage<Shared>();
    const validationText = useValidationText();
    const lang = props.locale === 'am' ? 'am' : 'en';
    const t = (english: string, amharic?: string | null) =>
        lang === 'am' && amharic ? amharic : english;
    const money = (minor: number) => formatMoney(minor, lang);
    return {
        t,
        lang,
        money,
        validationText,
        user: props.auth?.user ?? null,
        cartCount: Number(props.cartCount ?? 0),
        spinEnabled: props.spinEnabled === true,
        affiliateEnabled: props.affiliateEnabled === true,
        support: props.support ?? {},
        staging: props.staging === true,
    };
}

export function Brand({ stacked = false }: { stacked?: boolean }) {
    return (
        <Link href="/" className="bc-brand">
            <img
                className={stacked ? 'bc-logo-stacked' : 'bc-logo-horizontal'}
                src={stacked ? '/brand/birrcart.png' : '/brand/birrcart-horizontal.png'}
                width={stacked ? 320 : 545}
                height={stacked ? 275 : 138}
                alt="BirrCart"
                loading={stacked ? 'lazy' : 'eager'}
            />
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
    const {
        t,
        lang,
        user,
        cartCount,
        spinEnabled,
        affiliateEnabled,
        support,
        staging,
    } = useStore();
    const { url, props } = usePage<Shared>();
    const nextLanguage = lang === 'en' ? 'am' : 'en';
    const { resolvedAppearance, updateAppearance } = useAppearance();
    useEffect(() => {
        document.documentElement.lang = lang;
        let refreshing = false;
        const syncLanguage = () => {
            if (refreshing || document.hidden) return;
            const preference = document.cookie.match(/(?:^|;\s*)birrcart_language=(en|am)(?:;|$)/)?.[1];
            if (preference && preference !== lang) {
                refreshing = true;
                router.reload({ onFinish: () => { refreshing = false; } });
            }
        };
        const frame = requestAnimationFrame(syncLanguage);
        window.addEventListener('pageshow', syncLanguage);
        document.addEventListener('visibilitychange', syncLanguage);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('pageshow', syncLanguage);
            document.removeEventListener('visibilitychange', syncLanguage);
        };
    }, [lang, url]);
    const isDark = resolvedAppearance === 'dark';
    const nav = [
        ['/', t('Home', 'መነሻ')],
        ['/shop', t('Shop', 'ሱቅ')],
        ['/digital-products', t('Digital products', 'ዲጂታል ምርቶች')],
        ['/services', t('Services', 'አገልግሎቶች')],
        ['/shop?kind=bundle', t('Bundles', 'ጥቅሎች')],
        ...(affiliateEnabled
            ? [
                  [
                      '/affiliate-program',
                      t('Earn with BirrCart', 'ከብር ካርት ጋር ይሥሩ'),
                  ],
              ]
            : []),
    ];
    const auxiliary = [
        ['/about', t('About us', 'ስለ እኛ')],
        ['/contact', t('Contact', 'ያግኙን')],
        ['/support', t('Support', 'ድጋፍ')],
        ['/privacy', t('Privacy', 'ግላዊነት')],
    ];
    const account = user ? '/account' : '/login';
    const accountLabel = user ? t('My account', 'መለያዬ') : t('Sign in', 'ይግቡ');
    const current = new URL(url, 'https://birrcart.invalid');
    const catalogPage = [
        '/shop',
        '/digital-products',
        '/services',
        '/search',
    ].includes(current.pathname);
    const term = catalogPage ? (current.searchParams.get('q') ?? '') : '';
    const kind =
        current.pathname === '/digital-products'
            ? 'digital'
            : current.pathname === '/services'
              ? 'service'
              : catalogPage
                ? (current.searchParams.get('kind') ?? '')
                : '';
    const activeHref =
        current.pathname === '/shop' && kind === 'bundle'
            ? '/shop?kind=bundle'
            : current.pathname;
    const fullImage = canonical
        ? new URL(image || '/brand/birrcart.png', canonical).href
        : undefined;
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
                aria-current={activeHref === href ? 'page' : undefined}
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
            <header className="bc-masthead">
                <div className="bc-top">
                    <div className="bc-wrap bc-top-inner">
                        <span>
                            <MapPin size={15} />{' '}
                            {t('Addis Ababa, Ethiopia', 'አዲስ አበባ፣ ኢትዮጵያ')}
                        </span>
                        <div className="bc-tools">
                            <Link className="bc-top-help" href="/support">
                                {t('Help', 'እርዳታ')}
                            </Link>
                            <form
                                method="post"
                                action={'/language/' + nextLanguage}
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    const path = window.location.pathname + window.location.search;
                                    const fragment = window.location.hash;
                                    router.post('/language/' + nextLanguage, { return_to: path }, {
                                        preserveScroll: true,
                                        preserveState: true,
                                        replace: true,
                                        onSuccess: () => {
                                            if (fragment) router.replace({ url: path + fragment, preserveScroll: true, preserveState: true });
                                        },
                                    });
                                }}
                            >
                                <input type="hidden" name="_token" value={props.csrfToken ?? ''} />
                                <input type="hidden" name="return_to" value={url} />
                                <button type="submit" lang={nextLanguage} title={t('Change language', 'ቋንቋ ቀይር')}>
                                    <Globe2 size={15} aria-hidden="true" />
                                    {nextLanguage === 'am' ? 'አማርኛ' : 'English'}
                                </button>
                            </form>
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
                                <Sun size={16} className="bc-theme-sun" />
                                <Moon size={16} className="bc-theme-moon" />
                            </button>
                        </div>
                    </div>
                </div>
                <div className="bc-header bc-wrap">
                    <div className="bc-brand-group">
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
                        <Brand />
                    </div>
                    <form
                        key={url}
                        className="bc-global-search"
                        action="/search"
                        method="get"
                        role="search"
                        aria-label={t('Search the store', 'ሱቁን ይፈልጉ')}
                    >
                        <select
                            name="kind"
                            defaultValue={kind}
                            aria-label={t('Search department', 'የፍለጋ ምድብ')}
                        >
                            <option value="">{t('All', 'ሁሉም')}</option>
                            <option value="physical">
                                {t('Goods', 'ዕቃዎች')}
                            </option>
                            <option value="digital">
                                {t('Downloads', 'ውርዶች')}
                            </option>
                            <option value="service">
                                {t('Services', 'አገልግሎቶች')}
                            </option>
                            <option value="bundle">
                                {t('Bundles', 'ጥቅሎች')}
                            </option>
                        </select>
                        {catalogPage &&
                            ['category', 'sort'].map((key) => {
                                const value = current.searchParams.get(key);
                                return value ? (
                                    <input
                                        key={key}
                                        type="hidden"
                                        name={key}
                                        value={value}
                                    />
                                ) : null;
                            })}
                        <input
                            name="q"
                            type="search"
                            maxLength={120}
                            defaultValue={term}
                            aria-label={t('Search the store', 'ሱቁን ይፈልጉ')}
                            placeholder={t('Search BirrCart', 'በብር ካርት ይፈልጉ')}
                        />
                        <button type="submit" aria-label={t('Search', 'ይፈልጉ')}>
                            <Search aria-hidden="true" />
                        </button>
                    </form>
                    <div className="bc-header-actions">
                        <Link
                            className="bc-account-link"
                            href={account}
                            aria-label={accountLabel}
                        >
                            <UserRound aria-hidden="true" />
                            <span>{accountLabel}</span>
                        </Link>
                        <Link className="bc-bag" href="/cart">
                            <ShoppingBag size={18} aria-hidden="true" />
                            <span className="bc-bag-word">
                                {t('Cart', 'ጋሪ')}
                            </span>
                            <CartCount count={cartCount} />
                        </Link>
                    </div>
                </div>
                <div className="bc-nav-line">
                    <nav
                        className="bc-desktop-nav bc-wrap"
                        aria-label={t('Main navigation', 'ዋና ዝርዝር')}
                    >
                        {links(nav)}
                    </nav>
                </div>
            </header>
            <main id="main-store" tabIndex={-1}>
                {children}
            </main>
            <footer className="bc-footer">
                <div className="bc-wrap bc-footer-main">
                    <div>
                        <Brand stacked />
                    </div>
                    <div>
                        <h2>{t('Shop', 'ይግዙ')}</h2>
                        {links(nav.slice(1))}
                        {spinEnabled && (
                            <Link href="/spin-and-win">
                                {t('Spin & Win', 'አሽከርክርና አሸንፍ')}
                            </Link>
                        )}
                    </div>
                    <div>
                        <h2>{t('Customer care', 'የደንበኞች አገልግሎት')}</h2>
                        {links(auxiliary)}
                        {support.whatsapp && (
                            <a href={support.whatsapp}>WhatsApp</a>
                        )}
                        {support.telegram && (
                            <a href={support.telegram}>Telegram</a>
                        )}
                    </div>
                </div>
            </footer>
        </div>
    );
}
