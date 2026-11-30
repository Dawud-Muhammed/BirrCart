import { Link } from '@inertiajs/react';
import { ChevronRight, Download, Layers3, Package } from 'lucide-react';
import { useRef } from 'react';
import {
    ProductCard,
    ProductImage,
    ProductPrice,
} from '../../components/store/ProductCard';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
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
    const artDirected =
        hero?.slug === 'studio-desk-pack' &&
        hero.image === '/images/store/studio-desk-pack.webp';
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
    const track = useRef<HTMLUListElement>(null);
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
            <div className="bc-home">
                {hero ? (
                    <section
                        className={
                            'bc-offer' + (artDirected ? ' bc-offer-studio' : '')
                        }
                    >
                        <figure className="bc-offer-figure" aria-hidden="true">
                            {artDirected ? (
                                <picture className="bc-offer-exposure">
                                    <source
                                        media="(max-width: 40rem)"
                                        type="image/avif"
                                        srcSet="/images/store/studio-pack-mobile-480.avif 480w, /images/store/studio-pack-mobile-850.avif 850w"
                                        sizes="56vw"
                                    />
                                    <source
                                        media="(max-width: 40rem)"
                                        srcSet="/images/store/studio-pack-mobile-480.webp 480w, /images/store/studio-pack-mobile-850.webp 850w"
                                        sizes="56vw"
                                    />
                                    <source
                                        type="image/avif"
                                        srcSet="/images/store/studio-pack-hero-480.avif 480w, /images/store/studio-pack-hero-850.avif 850w, /images/store/studio-pack-hero-1380.avif 1380w"
                                        sizes="100vw"
                                    />
                                    <img
                                        src="/images/store/studio-pack-hero-850.webp"
                                        srcSet="/images/store/studio-pack-hero-480.webp 480w, /images/store/studio-pack-hero-850.webp 850w, /images/store/studio-pack-hero-1380.webp 1380w"
                                        sizes="100vw"
                                        width={1380}
                                        height={575}
                                        fetchPriority="high"
                                        alt=""
                                    />
                                </picture>
                            ) : (
                                <div className="bc-offer-exposure">
                                    <ProductImage
                                        product={hero}
                                        priority
                                        decorative
                                        sizes="50vw"
                                    />
                                </div>
                            )}
                        </figure>
                        <div className="bc-wrap bc-offer-inner">
                            <div className="bc-offer-copy">
                                <p className="bc-offer-label">
                                    {packs.length
                                        ? t('This week’s pick', 'የዚህ ሳምንት ምርጫ')
                                        : t('Featured product', 'የተመረጠ ምርት')}
                                </p>
                                <h1>
                                    {t(
                                        feature?.title || hero.name,
                                        feature?.title_am || hero.name_am,
                                    )}
                                </h1>
                                <p className="bc-offer-description">
                                    {shortDescriptions[description] ??
                                        description}
                                </p>
                                <div className="bc-offer-actions">
                                    <Link
                                        className="bc-button"
                                        href={'/products/' + hero.slug}
                                    >
                                        {hero.kind === 'bundle'
                                            ? t('Shop the pack', 'ጥቅሉን ይመልከቱ')
                                            : t('View product', 'ምርቱን ይመልከቱ')}
                                    </Link>
                                    <ProductPrice product={hero} />
                                </div>
                            </div>
                        </div>
                    </section>
                ) : (
                    <section className="bc-wrap bc-simple-hero">
                        <h1>{t('Shop BirrCart', 'በብር ካርት ይግዙ')}</h1>
                        <Link href="/shop" className="bc-button">
                            {t('Browse the shop', 'ሱቁን ይጎብኙ')}
                        </Link>
                    </section>
                )}
                <div className="bc-wrap bc-home-body">
                    {catalog.length > 0 && (
                        <ul className="bc-shopping-notes">
                            {catalog.some(
                                (item) => item.kind === 'physical',
                            ) && (
                                <li>
                                    <Package aria-hidden="true" />
                                    <div>
                                        <strong>
                                            {t(
                                                'Addis Ababa delivery',
                                                'በአዲስ አበባ ማድረስ',
                                            )}
                                        </strong>
                                        <span>
                                            {t(
                                                'Check your area at checkout',
                                                'ሲያዙ አካባቢዎን ይምረጡ',
                                            )}
                                        </span>
                                    </div>
                                </li>
                            )}
                            {catalog.some(
                                (item) => item.kind === 'digital',
                            ) && (
                                <li>
                                    <Download aria-hidden="true" />
                                    <div>
                                        <strong>
                                            {t(
                                                'Digital downloads',
                                                'ዲጂታል ማውረጃዎች',
                                            )}
                                        </strong>
                                        <span>
                                            {t(
                                                'Get your files after payment',
                                                'ክፍያዎ ሲረጋገጥ ያውርዱ',
                                            )}
                                        </span>
                                    </div>
                                </li>
                            )}
                            {catalog.some(
                                (item) =>
                                    item.kind === 'physical' ||
                                    item.kind === 'bundle',
                            ) && (
                                <li>
                                    <Layers3 aria-hidden="true" />
                                    <div>
                                        <strong>
                                            {t('Order updates', 'የትዕዛዝ ሁኔታ')}
                                        </strong>
                                        <span>
                                            {t(
                                                'Follow your delivery on your receipt',
                                                'የማድረስ ሂደቱን በደረሰኝዎ ይከታተሉ',
                                            )}
                                        </span>
                                    </div>
                                </li>
                            )}
                        </ul>
                    )}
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
                                                    sizes="112px"
                                                    decorative
                                                />
                                            </span>
                                            <span>{name}</span>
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
