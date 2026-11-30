import { Link } from '@inertiajs/react';
import {
    BriefcaseBusiness,
    Download,
    Gift,
    Layers3,
    Package,
    Sparkles,
} from 'lucide-react';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import {
    EarnLink,
    ProductCard,
    ProductImage,
    ProductPrice,
} from '../../components/store/ProductCard';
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
    const categories = [
        {
            name: t('Physical goods', 'ዕቃዎች'),
            href: '/shop?kind=physical',
            icon: Package,
            sub: t('Delivered in Addis', 'በአዲስ አበባ የሚደርሱ'),
        },
        {
            name: t('Digital products', 'ዲጂታል ምርቶች'),
            href: '/digital-products',
            icon: Download,
            sub: t('Ready to download', 'ለማውረድ ዝግጁ'),
        },
        {
            name: t('Services', 'አገልግሎቶች'),
            href: '/services',
            icon: BriefcaseBusiness,
            sub: t('Book studio work', 'የስቱዲዮ ሥራ ይዘዙ'),
        },
        {
            name: t('Bundles', 'ጥቅሎች'),
            href: '/shop?kind=bundle',
            icon: Layers3,
            sub: t('Curated combinations', 'በአንድነት የተመረጡ'),
        },
    ];
    function collection(
        title: string,
        list: Product[],
        link: string,
        label: string,
    ) {
        return (
            list.length > 0 && (
                <section className="bc-section">
                    <div className="bc-heading-row">
                        <h2>{title}</h2>
                        <Link className="bc-text-link" href={link}>
                            {label}
                        </Link>
                    </div>
                    <div className="bc-card-grid">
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
                    <section className="bc-hero">
                        <div className="bc-hero-copy">
                            <div className="bc-kicker">
                                <span />
                                {t('Weekly featured pack', 'የሳምንቱ የተመረጠ ጥቅል')}
                            </div>
                            <h1>
                                {t(
                                    pack.title || hero.name,
                                    pack.title_am || hero.name_am,
                                )}
                            </h1>
                            <p>
                                {t(
                                    pack.body || hero.description,
                                    pack.body_am || hero.description_am,
                                )}
                            </p>
                            <div className="bc-hero-purchase">
                                <Link
                                    className="bc-button"
                                    href={'/products/' + hero.slug}
                                >
                                    <Layers3 size={18} />
                                    {t('Shop the pack', 'ጥቅሉን ይመልከቱ')}
                                </Link>
                                <ProductPrice product={hero} />
                            </div>
                        </div>
                        <Link
                            className="bc-hero-art"
                            href={'/products/' + hero.slug}
                        >
                            <ProductImage product={hero} priority />
                        </Link>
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
                <div className="bc-category-strip">
                    {categories.map(({ name, href, icon: Icon, sub }) => (
                        <Link href={href} key={href}>
                            <span className="bc-category-icon">
                                <Icon strokeWidth={1.6} />
                            </span>
                            <span>
                                <b>{name}</b>
                                <small>{sub}</small>
                            </span>
                        </Link>
                    ))}
                </div>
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
                                <blockquote>{t(review.body ?? '', review.body_am)}</blockquote>
                                <figcaption>{t(review.title ?? '', review.title_am)}</figcaption>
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
                        <Gift />
                        <div>
                            <h2>{t('Refer a friend', 'ለጓደኛ ያስተዋውቁ')}</h2>
                            <EarnLink />
                        </div>
                    </div>
                    {spinEnabled && (
                        <div>
                            <Sparkles />
                            <div>
                                <h2>
                                    {t('Free store rewards', 'ነጻ የሱቅ ሽልማቶች')}
                                </h2>
                                <Link
                                    className="bc-text-link"
                                    href="/spin-and-win"
                                >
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
