import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ProductCard, ProductImage } from '../../components/store/ProductCard';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import { StudioHero } from '../../components/store/StudioHero';
import { SectionHeader } from '../../components/store/system';
import type { HomeSection, Product } from '../../components/store/types';

function distinctProducts(items: Product[]) {
    return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

export default function Home({
    sections,
    products,
    deals,
    canonical,
}: {
    sections: HomeSection[];
    products: Product[];
    deals: Product[];
    canonical: string;
}) {
    const { t, spinEnabled } = useStore();
    const arranged = (slot: HomeSection['slot']) =>
        sections.filter((section) => section.slot === slot && section.product);
    const packs = arranged('weekly_pack');
    const picks = arranged('featured');
    const recommendations = arranged('recommended');
    const feature = packs[0] ?? picks[0];
    const hero = feature?.product ?? products[0];
    const description = t(
        feature?.body || hero?.description || '',
        feature?.body_am || hero?.description_am,
    );
    const shortDescriptions: Record<string, string> = {
        'A clothbound notebook for your desk and a printable weekly planner for the plans ahead.':
            'A clothbound notebook and a printable weekly planner.',
        'ለጠረጴዛዎ በጨርቅ የተሸፈነ ማስታወሻና ለቀጣዩ ሳምንት ሊታተም የሚችል የእቅድ ቅጽ።':
            'በጨርቅ የተሸፈነ ማስታወሻና የሳምንት እቅድ ቅጽ።',
    };
    const others = distinctProducts(
        packs.slice(1).map((section) => section.product!),
    ).filter((item) => item.id !== hero?.id);
    const excluded = new Set([hero?.id, ...others.map((item) => item.id)]);
    const offers = deals.filter(
        (item) => item.selling_minor < item.price_minor,
    );
    const spotlight = recommendations.find(
        ({ product }) =>
            product &&
            !excluded.has(product.id) &&
            !offers.some((offer) => offer.id === product.id),
    );
    if (spotlight?.product) excluded.add(spotlight.product.id);
    const selection = distinctProducts([
        ...offers,
        ...picks.map((section) => section.product!),
        ...recommendations.map((section) => section.product!),
    ]).filter((item) => !excluded.has(item.id));
    for (const item of products) {
        if (selection.length >= 5) break;
        if (
            !excluded.has(item.id) &&
            !selection.some((selected) => selected.id === item.id)
        )
            selection.push(item);
    }
    const catalog = distinctProducts([
        ...products,
        ...selection,
        ...sections.flatMap(({ product }) => (product ? [product] : [])),
    ]);
    const listings = [
        {
            kind: 'physical',
            name: t('Stationery', 'የጽሕፈት መሳሪያ'),
            href: '/shop?kind=physical',
        },
        {
            kind: 'digital',
            name: t('Downloads', 'ማውረጃዎች'),
            href: '/digital-products',
        },
        { kind: 'service', name: t('Services', 'አገልግሎቶች'), href: '/services' },
        { kind: 'bundle', name: t('Packs', 'ጥቅሎች'), href: '/shop?kind=bundle' },
    ].flatMap((group) => {
        const product = catalog.find((item) => item.kind === group.kind);
        if (!product) return [];
        const name =
            group.kind === 'physical' &&
            catalog.some(
                (item) =>
                    item.kind === 'physical' && item.category !== 'Stationery',
            )
                ? t('Physical goods', 'ዕቃዎች')
                : group.name;
        return [{ name, href: group.href, product }];
    });
    const audiences = new Map([
        ['Students', t('For students', 'ለተማሪዎች')],
        ['Content Creators', t('For creators', 'ለፈጣሪዎች')],
        ['Small Businesses', t('For businesses', 'ለንግድ ባለቤቶች')],
    ]);
    for (const [category, name] of audiences) {
        const product = catalog.find(
            (item) => item.category === category && item.kind === 'digital',
        );
        if (product)
            listings.push({
                name,
                href:
                    '/digital-products?category=' +
                    encodeURIComponent(category),
                product,
            });
    }
    const banners = sections.filter(
        (section) =>
            section.slot === 'banner' && (section.title || section.body),
    );
    const reviews = sections.filter(
        (section) => section.slot === 'review' && section.body,
    );
    const home = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLUListElement>(null);
    useEffect(() => {
        const root = home.current;
        const connection = (
            navigator as Navigator & { connection?: { saveData?: boolean } }
        ).connection;
        if (
            !root ||
            connection?.saveData ||
            matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return;
        let current = true;
        let release: (() => void) | undefined;
        const start = () => {
            void import('../../components/store/homeMotion').then(
                ({ animateHome }) => {
                    if (current) release = animateHome(root);
                },
                () => {
                    /* The server-rendered products remain available. */
                },
            );
        };
        window.addEventListener('scroll', start, { passive: true, once: true });
        return () => {
            current = false;
            window.removeEventListener('scroll', start);
            release?.();
        };
    }, []);
    function moveCategories(direction: -1 | 1) {
        const row = track.current;
        if (row)
            row.scrollBy({
                left: direction * row.clientWidth * 0.75,
                behavior: 'instant',
            });
    }
    function revealCategory(link: HTMLElement) {
        const row = track.current;
        if (!row || row.scrollWidth <= row.clientWidth) return;
        const bounds = row.getBoundingClientRect();
        const item = link.getBoundingClientRect();
        if (item.left < bounds.left || item.right > bounds.right)
            row.scrollBy({
                left: item.left - bounds.left - row.clientLeft,
                behavior: 'instant',
            });
    }
    return (
        <StoreLayout
            title={t('BirrCart store', 'የብር ካርት ሱቅ')}
            canonical={canonical}
            image={hero?.image}
        >
            <div className="bc-home bc-cinema-home" ref={home}>
                {hero ? (
                    <StudioHero
                        key={hero.id}
                        product={hero}
                        weekly={packs.length > 0}
                        title={t(
                            feature?.title || hero.name,
                            feature?.title_am || hero.name_am,
                        )}
                        description={
                            shortDescriptions[description] ?? description
                        }
                    />
                ) : (
                    <section className="bc-wrap bc-simple-hero">
                        <h1>{t('Shop BirrCart', 'በብር ካርት ይግዙ')}</h1>
                        <Link href="/shop" className="bc-button">
                            {t('Browse the shop', 'ሱቁን ይጎብኙ')}
                        </Link>
                    </section>
                )}
                <div className="bc-wrap bc-home-body">
                    {listings.length > 0 && (
                        <section className="bc-departments">
                            <SectionHeader
                                title={t('Shop by category', 'በምድብ ይግዙ')}
                                action={
                                    <div className="bc-category-tools">
                                        <Link
                                            className="bc-text-link"
                                            href="/shop"
                                        >
                                            {t('View all', 'ሁሉንም ይመልከቱ')}
                                        </Link>
                                        <div className="bc-track-controls">
                                            <button
                                                type="button"
                                                aria-controls="store-categories"
                                                aria-label={t(
                                                    'Previous categories',
                                                    'ቀዳሚ ምድቦች',
                                                )}
                                                onClick={() =>
                                                    moveCategories(-1)
                                                }
                                            >
                                                <ChevronRight
                                                    className="bc-previous-chevron"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                aria-controls="store-categories"
                                                aria-label={t(
                                                    'Next categories',
                                                    'ቀጣይ ምድቦች',
                                                )}
                                                onClick={() =>
                                                    moveCategories(1)
                                                }
                                            >
                                                <ChevronRight aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>
                                }
                            />
                            <ul
                                ref={track}
                                id="store-categories"
                                className="bc-department-list"
                            >
                                {listings.map(({ name, href, product }) => (
                                    <li key={href}>
                                        <Link
                                            className="bc-department"
                                            href={href}
                                            onFocus={(event) =>
                                                revealCategory(
                                                    event.currentTarget,
                                                )
                                            }
                                        >
                                            <span
                                                className="bc-department-pic"
                                                aria-hidden="true"
                                            >
                                                <ProductImage
                                                    product={product}
                                                    sizes="(min-width: 48rem) 27vw, 170px"
                                                    decorative
                                                />
                                            </span>
                                            <span className="bc-bento-label">
                                                {name}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                    {selection.length > 0 && (
                        <section className="bc-section bc-retail-shelf">
                            <SectionHeader
                                title={
                                    offers.some((item) =>
                                        selection.some((p) => p.id === item.id),
                                    )
                                        ? t(
                                              'Deals & featured products',
                                              'ቅናሾችና የተመረጡ ምርቶች',
                                          )
                                        : t('Featured products', 'የተመረጡ ምርቶች')
                                }
                                action={
                                    <Link className="bc-text-link" href="/shop">
                                        {t(
                                            'Shop all products',
                                            'ሁሉንም ምርቶች ይመልከቱ',
                                        )}
                                    </Link>
                                }
                            />
                            <div className="bc-product-shelf">
                                {selection.map((product) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                    />
                                ))}
                            </div>
                        </section>
                    )}
                    {spotlight?.product && (
                        <section className="bc-spotlight">
                            <div className="bc-spotlight-copy">
                                <h2>
                                    {t(
                                        spotlight.title ||
                                            spotlight.product.name,
                                        spotlight.title_am ||
                                            spotlight.product.name_am,
                                    )}
                                </h2>
                                <p>
                                    {t(
                                        spotlight.body ||
                                            spotlight.product.description,
                                        spotlight.body_am ||
                                            spotlight.product.description_am,
                                    )}
                                </p>
                                <Link
                                    className="bc-button"
                                    href={'/products/' + spotlight.product.slug}
                                >
                                    {t('View details', 'ዝርዝሩን ይመልከቱ')}
                                </Link>
                            </div>
                            <div className="bc-spotlight-art">
                                <ProductImage
                                    product={spotlight.product}
                                    decorative
                                    sizes="(max-width: 40rem) 38vw, 30vw"
                                />
                            </div>
                        </section>
                    )}
                    {others.length > 0 && (
                        <section className="bc-section bc-retail-shelf">
                            <SectionHeader
                                title={t('More packs', 'ተጨማሪ ጥቅሎች')}
                            />
                            <div className="bc-product-shelf">
                                {others.map((item) => (
                                    <ProductCard key={item.id} product={item} />
                                ))}
                            </div>
                        </section>
                    )}
                    {banners.map((section, i) => (
                        <aside className="bc-banner" key={i}>
                            {section.title && (
                                <strong>
                                    {t(section.title, section.title_am)}
                                </strong>
                            )}
                            {section.body && (
                                <p>{t(section.body, section.body_am)}</p>
                            )}
                            {section.product && (
                                <Link
                                    className="bc-text-link"
                                    href={'/products/' + section.product.slug}
                                >
                                    {t(
                                        section.product.name,
                                        section.product.name_am,
                                    )}
                                </Link>
                            )}
                        </aside>
                    ))}
                    {reviews.length > 0 && (
                        <section className="bc-section bc-home-reviews">
                            <SectionHeader
                                title={t('Customer reviews', 'የደንበኞች አስተያየቶች')}
                            />
                            {reviews.map((review, i) => (
                                <figure key={i}>
                                    <blockquote>
                                        {t(review.body ?? '', review.body_am)}
                                    </blockquote>
                                    <figcaption>
                                        {t(review.title ?? '', review.title_am)}
                                    </figcaption>
                                </figure>
                            ))}
                        </section>
                    )}
                    {spinEnabled && (
                        <Link className="bc-text-link" href="/spin-and-win">
                            {t('Spin & Win', 'አሽከርክርና አሸንፍ')}
                        </Link>
                    )}
                </div>
            </div>
        </StoreLayout>
    );
}
