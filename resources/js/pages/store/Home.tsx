import { Link } from '@inertiajs/react';
import { useRef } from 'react';
import {
    BriefcaseBusiness,
    ChevronRight,
    Download,
    Layers3,
    Package,
} from 'lucide-react';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import {
    EarnLink,
    ProductCard,
    ProductImage,
    ProductPrice,
} from '../../components/store/ProductCard';
import { SectionHeader } from '../../components/store/system';
import type { HomeSection, Product } from '../../components/store/types';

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
    const pack = sections.find((s) => s.slot === 'weekly_pack' && s.product),
        hero = pack?.product;
    const picks = sections
        .filter((s) => s.slot === 'featured' && s.product)
        .map((s) => s.product!);
    const recommended = sections
        .filter((s) => s.slot === 'recommended' && s.product)
        .map((s) => s.product!);
    const banners = sections.filter((s) => s.slot === 'banner' && s.title);
    const reviews = sections.filter((s) => s.slot === 'review' && s.body);
    const track = useRef<HTMLUListElement>(null);
    const categories = [
        {
            kind: 'physical',
            icon: Package,
            name: t('Physical goods', 'ዕቃዎች'),
            href: '/shop?kind=physical',
        },
        {
            kind: 'digital',
            icon: Download,
            name: t('Digital products', 'ዲጂታል ምርቶች'),
            href: '/digital-products',
        },
        {
            kind: 'service',
            icon: BriefcaseBusiness,
            name: t('Services', 'አገልግሎቶች'),
            href: '/services',
        },
        {
            kind: 'bundle',
            icon: Layers3,
            name: t('Bundles', 'ጥቅሎች'),
            href: '/shop?kind=bundle',
        },
    ] as const;
    const categoryExamples = [...picks, ...(hero ? [hero] : []), ...products];
    const otherPacks = sections.filter(
        (s) => s.slot === 'weekly_pack' && s.product && s !== pack,
    );

    function moveCategories(direction: -1 | 1) {
        const row = track.current;
        if (!row) return;
        row.scrollBy({ left: direction * row.clientWidth * 0.75, behavior: 'instant' });
    }

    function revealCategory(link: HTMLElement) {
        const row = track.current;
        if (!row || row.scrollWidth <= row.clientWidth) return;
        const bounds = row.getBoundingClientRect();
        const item = link.getBoundingClientRect();
        if (item.left < bounds.left || item.right > bounds.right) {
            row.scrollBy({ left: item.left - bounds.left - row.clientLeft, behavior: 'instant' });
        }
    }

    function collection(title: string, list: Product[], link: string, label: string) {
        return (
            list.length > 0 && (
                <section className="bc-section">
                    <SectionHeader
                        title={title}
                        action={
                            <Link className="bc-text-link" href={link}>
                                {label}
                            </Link>
                        }
                    />
                    <div className="bc-product-shelf">
                        {list.map((p) => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                </section>
            )
        );
    }
    return (
        <StoreLayout
            title={t('BirrCart store', 'የብር ካርት ሱቅ')}
            canonical={canonical}
            image={hero?.image}
        >
            <div className="bc-wrap bc-home">
                {banners.map((s, i) => (
                    <div className="bc-banner" key={i}>
                        <strong>{t(s.title ?? '', s.title_am)}</strong>{' '}
                        {t(s.body ?? '', s.body_am)}{' '}
                        {s.product && (
                            <Link
                                className="bc-text-link"
                                href={'/products/' + s.product.slug}
                            >
                                {t(s.product.name, s.product.name_am)}
                            </Link>
                        )}
                    </div>
                ))}
                {hero && pack ? (
                    <section className="bc-offer">
                        <div className="bc-offer-copy">
                            <p className="bc-offer-label">
                                <span aria-hidden="true" />
                                {t('Weekly featured pack', 'የሳምንቱ የተመረጠ ጥቅል')}
                            </p>
                            <h1>
                                {t(
                                    pack.title || hero.name,
                                    pack.title_am || hero.name_am,
                                )}
                            </h1>
                            <p className="bc-offer-description">
                                {t(
                                    pack.body || hero.description,
                                    pack.body_am || hero.description_am,
                                )}
                            </p>
                            <div className="bc-offer-actions">
                                <ProductPrice product={hero} />
                                <Link
                                    className="bc-button"
                                    href={'/products/' + hero.slug}
                                >
                                    {t('Shop the pack', 'ጥቅሉን ይመልከቱ')}
                                </Link>
                            </div>
                        </div>
                        <figure className="bc-offer-figure">
                            {hero.image === '/images/store/studio-desk-pack.webp' ? (
                                <>
                                    <picture className="bc-offer-exposure">
                                        <source
                                            type="image/avif"
                                            srcSet="/images/store/studio-still-life-480.avif 480w, /images/store/studio-still-life-850.avif 850w, /images/store/studio-still-life-1380.avif 1380w"
                                            sizes="(min-width: 48rem) 50vw, 100vw"
                                        />
                                        <img
                                            src="/images/store/studio-still-life-850.webp"
                                            srcSet="/images/store/studio-still-life-480.webp 480w, /images/store/studio-still-life-850.webp 850w, /images/store/studio-still-life-1380.webp 1380w"
                                            sizes="(min-width: 48rem) 50vw, 100vw"
                                            width={850}
                                            height={680}
                                            fetchPriority="high"
                                            alt={t(
                                                'A green journal and pen on a studio table',
                                                'በስቱዲዮ ጠረጴዛ ላይ ያሉ አረንጓዴ ማስታወሻና እስክሪብቶ',
                                            )}
                                        />
                                    </picture>
                                    <figcaption className="bc-offer-caption">
                                        {t('Studio still life', 'የስቱዲዮ ፎቶ')}
                                    </figcaption>
                                    <Link
                                        className="bc-offer-preview"
                                        href={'/products/' + hero.slug}
                                    >
                                        <ProductImage
                                            product={hero}
                                            sizes="100px"
                                            decorative
                                        />
                                        <span>{t('Pack preview', 'የጥቅሉ ምስል')}</span>
                                    </Link>
                                </>
                            ) : (
                                <Link
                                    className="bc-offer-exposure"
                                    aria-label={t(hero.name, hero.name_am)}
                                    href={'/products/' + hero.slug}
                                >
                                    <ProductImage product={hero} priority />
                                </Link>
                            )}
                            <span className="bc-offer-seal" aria-hidden="true">
                                ብር
                            </span>
                        </figure>
                    </section>
                ) : (
                    <section className="bc-simple-hero">
                        <h1>{t('The BirrCart store', 'የብር ካርት ሱቅ')}</h1>
                        <p>
                            {t(
                                'Physical goods, digital products and studio services in Addis Ababa.',
                                'በአዲስ አበባ ዕቃዎች፣ ዲጂታል ምርቶችና የስቱዲዮ አገልግሎቶች።',
                            )}
                        </p>
                        <Link href="/shop" className="bc-button">
                            {t('Browse the shop', 'ሱቁን ይጎብኙ')}
                        </Link>
                    </section>
                )}
                <section className="bc-departments">
                    <SectionHeader
                        title={t('Shop by category', 'በምድብ ይግዙ')}
                        action={
                            <div className="bc-track-controls">
                                <button
                                    type="button"
                                    aria-controls="store-categories"
                                    aria-label={t('Previous categories', 'ቀዳሚ ምድቦች')}
                                    onClick={() => moveCategories(-1)}
                                >
                                    <ChevronRight className="bc-previous-chevron" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    aria-controls="store-categories"
                                    aria-label={t('Next categories', 'ቀጣይ ምድቦች')}
                                    onClick={() => moveCategories(1)}
                                >
                                    <ChevronRight aria-hidden="true" />
                                </button>
                            </div>
                        }
                    />
                    <ul ref={track} id="store-categories" className="bc-department-list">
                        {categories.map(({ kind, name, href, icon: Icon }) => {
                            const example = categoryExamples.find(
                                (p) => p.kind === kind && p.image,
                            );
                            return (
                                <li key={kind}>
                                    <Link href={href} className="bc-department" onFocus={event => revealCategory(event.currentTarget)}>
                                        <span
                                            className="bc-department-pic"
                                            aria-hidden="true"
                                        >
                                            {example ? (
                                                <ProductImage
                                                    product={example}
                                                    sizes="72px"
                                                    decorative
                                                />
                                            ) : (
                                                <Icon />
                                            )}
                                        </span>
                                        <span>{name}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
                {otherPacks.length > 0 && (
                    <section className="bc-section">
                        <SectionHeader title={t('Weekly packs', 'የሳምንቱ ጥቅሎች')} />
                        <div className="bc-pack-stack">
                            {otherPacks.map(
                                (s, index) =>
                                    s.product && (
                                        <ProductCard
                                            key={s.product.id + '-' + index}
                                            product={s.product}
                                        />
                                    ),
                            )}
                        </div>
                    </section>
                )}
                {collection(
                    t('The studio selection', 'የስቱዲዮ ምርጫ'),
                    picks.length ? picks : products.slice(0, 3),
                    '/shop',
                    t('Shop all products', 'ሁሉንም ምርቶች ይመልከቱ'),
                )}
                {collection(
                    t('Daily deals', 'የዕለቱ ቅናሾች'),
                    deals,
                    '/shop?sort=price-asc',
                    t('Browse the shop', 'ሱቁን ይጎብኙ'),
                )}
                {reviews.length > 0 && (
                    <section className="bc-section">
                        <h2>{t('Customer reviews', 'የደንበኞች አስተያየቶች')}</h2>
                        {reviews.map((review, i) => (
                            <figure className="bc-card" key={i}>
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
                {collection(
                    t('Recommended for you', 'ለእርስዎ የተመረጡ'),
                    recommended,
                    '/shop',
                    t('Browse the shop', 'ሱቁን ይጎብኙ'),
                )}
                <div className="bc-program-row">
                    <div>

                        <div>
                            <h2>{t('Refer a friend', 'ለጓደኛ ያስተዋውቁ')}</h2>
                            <EarnLink />
                        </div>
                    </div>
                    {spinEnabled && (
                        <div>

                            <div>
                                <h2>{t('Free store rewards', 'ነጻ የሱቅ ሽልማቶች')}</h2>
                                <Link className="bc-text-link" href="/spin-and-win">
                                    {t('Spin & Win', 'አሽከርክርና አሸንፍ')}
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </StoreLayout>
    );
}
