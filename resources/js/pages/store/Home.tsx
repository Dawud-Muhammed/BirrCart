import { Link } from '@inertiajs/react';
import { BriefcaseBusiness, Download, Layers3, Package } from 'lucide-react';
import { ProductCard, ProductImage } from '../../components/store/ProductCard';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import { FeaturedProduct } from '../../components/store/FeaturedProduct';
import { SectionHeader } from '../../components/store/system';
import type { HomeSection, Product } from '../../components/store/types';

function distinctProducts(items: Product[]) {
    return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

export default function Home({
    sections,
    products,
    deals,
    availableKinds,
    featuredSectionIndex,
    featuredComponents = [],
    canonical,
}: {
    sections: HomeSection[];
    products: Product[];
    deals: Product[];
    availableKinds: Product['kind'][];
    featuredSectionIndex: number | null;
    featuredComponents?: Product[];
    canonical: string;
}) {
    const { t, spinEnabled } = useStore();
    const feature =
        featuredSectionIndex == null
            ? undefined
            : sections[featuredSectionIndex];
    const hero = feature?.product ?? products[0];
    const offers = deals.filter(
        (item) => item.selling_minor < item.price_minor,
    );
    const selections = sections.filter((section) =>
        ['weekly_pack', 'featured', 'recommended'].includes(section.slot),
    );
    const spotlight = selections.find(
        (section) =>
            section.slot === 'recommended' &&
            section.product &&
            section.product.id !== hero?.id &&
            (section.title ||
                section.body ||
                section.title_am ||
                section.body_am),
    );
    const selection = distinctProducts([
        ...offers,
        ...selections.flatMap((section) =>
            section.product ? [section.product] : [],
        ),
        ...products,
    ])
        .filter(
            (item) =>
                item.id !== hero?.id && item.id !== spotlight?.product?.id,
        )
        .slice(0, 5);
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
            name: t('Downloads', 'ማውረጃዎች'),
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
            name: t('Packs', 'ጥቅሎች'),
            href: '/shop?kind=bundle',
        },
    ].filter((group) => availableKinds.some((kind) => kind === group.kind));
    const banners = sections.filter(
        (section) =>
            section.slot === 'banner' && (section.title || section.body),
    );
    const reviews = sections.filter(
        (section) => section.slot === 'review' && section.body,
    );
    return (
        <StoreLayout
            title={t('BirrCart store', 'የብር ካርት ሱቅ')}
            canonical={canonical}
            image={hero?.image ?? undefined}
        >
            <div className="bc-home">
                {hero ? (
                    <FeaturedProduct
                        key={hero.id}
                        product={hero}
                        weekly={feature?.slot === 'weekly_pack'}
                        parts={featuredComponents}
                        title={t(
                            feature?.title || hero.name,
                            feature?.title_am || hero.name_am,
                        )}
                        description={t(
                            feature?.body || hero.description,
                            feature?.body_am || hero.description_am,
                        )}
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
                    {categories.length > 0 && (
                        <section className="bc-departments">
                            <SectionHeader
                                title={t('Shop by category', 'በምድብ ይግዙ')}
                            />
                            <ul className="bc-department-list">
                                {categories.map(
                                    ({ name, href, icon: Icon }) => (
                                        <li key={href}>
                                            <Link
                                                className="bc-department"
                                                href={href}
                                            >
                                                <Icon aria-hidden="true" />
                                                <span>{name}</span>
                                            </Link>
                                        </li>
                                    ),
                                )}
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
