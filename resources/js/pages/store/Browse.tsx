import { Link } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { EarnLink, ProductCard } from '../../components/store/ProductCard';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import type { Product } from '../../components/store/types';

interface BrowseProps {
    scope: string;
    canonical: string;
    filters: { q: string; kind: string; category: string; sort: string };
    categories: string[];
    products: {
        data: Product[];
        total: number;
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
}
const categoriesAm: Record<string, string> = {
    'Business Owners': 'የንግድ ባለቤቶች',
    'Job Seekers': 'ሥራ ፈላጊዎች',
    Students: 'ተማሪዎች',
    'Content Creators': 'የይዘት ፈጣሪዎች',
    'Small Businesses': 'አነስተኛ ንግዶች',
    Designers: 'ዲዛይነሮች',
    Stationery: 'የጽሕፈት መሳሪያ',
    'Studio Packs': 'የስቱዲዮ ጥቅሎች',
    Design: 'ንድፍ',
    Branding: 'ብራንዲንግ',
    'Social Media': 'ማኅበራዊ ሚዲያ',
    'Video Editing': 'ቪዲዮ ኤዲቲንግ',
    'Content Creation': 'የይዘት ዝግጅት',
    'Website Design': 'የድረ ገጽ ንድፍ',
    'Catalogue Design': 'የካታሎግ ንድፍ',
    'Digital Marketing': 'ዲጂታል ግብይት',
};
export default function Browse({
    scope,
    canonical,
    filters,
    products,
    categories,
}: BrowseProps) {
    const { t } = useStore();
    const names: Record<string, string> = {
        shop: t('The shop', 'ሱቁ'),
        'digital-products': t('Digital products', 'ዲጂታል ምርቶች'),
        services: t('Studio services', 'የስቱዲዮ አገልግሎቶች'),
        search: t('Search the store', 'ሱቁን ይፈልጉ'),
    };
    const descriptions: Record<string, string> = {
        shop: t(
            'Browse physical goods, downloads, services and packs.',
            'ዕቃዎችን፣ ዲጂታል ምርቶችን፣ አገልግሎቶችንና ጥቅሎችን ይመልከቱ።',
        ),
        'digital-products': t(
            'Printable planners and practical templates. Download your files as soon as payment is verified.',
            'ሊታተሙ የሚችሉ የእቅድ ቅጾች። ክፍያዎ እንደተረጋገጠ ፋይሎችዎን ያውርዱ።',
        ),
        services: t(
            'Browse packages, deliverables and revision terms before ordering.',
            'ከማዘዝዎ በፊት ጥቅሎችን፣ የሚረከቡትን ሥራና የማሻሻያ ደንቦችን ይመልከቱ።',
        ),
        search: t(
            'Find a product, service or bundle by name or keyword.',
            'ምርት፣ አገልግሎት ወይም ጥቅል በስም ወይም ቁልፍ ቃል ይፈልጉ።',
        ),
    };
    return (
        <StoreLayout
            title={names[scope]}
            canonical={canonical}
            description={descriptions[scope]}
        >
            <div className="bc-wrap bc-page">
                <h1 className="bc-page-title">{names[scope]}</h1>
                <p className="bc-page-intro">{descriptions[scope]}</p>
                <form action={'/' + scope} method="get" className="bc-filters">
                    <label className="bc-field">
                        {t('Search', 'ይፈልጉ')}
                        <input
                            name="q"
                            type="search"
                            maxLength={120}
                            defaultValue={filters.q}
                            placeholder={t('Name or keyword', 'ስም ወይም ቁልፍ ቃል')}
                        />
                    </label>
                    {(scope === 'shop' || scope === 'search') && (
                        <label className="bc-field">
                            {t('Product type', 'የምርት ዓይነት')}
                            <select name="kind" defaultValue={filters.kind}>
                                <option value="">
                                    {t('All types', 'ሁሉም ዓይነቶች')}
                                </option>
                                {Object.entries({
                                    physical: t('Physical', 'ዕቃ'),
                                    digital: t('Digital', 'ዲጂታል'),
                                    service: t('Service', 'አገልግሎት'),
                                    bundle: t('Bundle', 'ጥቅል'),
                                }).map(([v, label]) => (
                                    <option key={v} value={v}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    <label className="bc-field">
                        {t('Category', 'ምድብ')}
                        <select name="category" defaultValue={filters.category}>
                            <option value="">
                                {t('All categories', 'ሁሉም ምድቦች')}
                            </option>
                            {categories.map((c) => (
                                <option key={c} value={c}>
                                    {t(c, categoriesAm[c])}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="bc-field">
                        {t('Sort by', 'ደርድር')}
                        <select name="sort" defaultValue={filters.sort}>
                            <option value="featured">
                                {t('Featured', 'የተመረጡ')}
                            </option>
                            <option value="price-asc">
                                {t('Price · low to high', 'ዋጋ · ከዝቅተኛ ወደ ከፍተኛ')}
                            </option>
                            <option value="price-desc">
                                {t('Price · high to low', 'ዋጋ · ከከፍተኛ ወደ ዝቅተኛ')}
                            </option>
                            <option value="name">{t('Name', 'ስም')}</option>
                        </select>
                    </label>
                    <button type="submit" className="bc-button">
                        <Search size={16} />
                        {t('Find', 'ፈልግ')}
                    </button>
                </form>
                <div className="bc-results-meta">
                    <strong>
                        {products.total}{' '}
                        {t(products.total === 1 ? 'result' : 'results', 'ውጤቶች')}
                    </strong>
                    <EarnLink />
                </div>
                {products.data.length ? (
                    <div className="bc-card-grid">
                        {products.data.map((p) => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>
                ) : (
                    <div className="bc-empty">
                        <h2 className="bc-compact-title">
                            {t('No matching items', 'ተዛማጅ ምርት አልተገኘም')}
                        </h2>
                        <p>
                            {t(
                                'Try another keyword or clear the filters.',
                                'ሌላ ቁልፍ ቃል ይሞክሩ ወይም ማጣሪያዎቹን ያጽዱ።',
                            )}
                        </p>
                        <Link
                            className="bc-button bc-secondary"
                            href={'/' + scope}
                        >
                            {t('Clear filters', 'ማጣሪያዎችን አጽዳ')}
                        </Link>
                    </div>
                )}
                {products.last_page > 1 && (
                    <nav
                        className="bc-pager"
                        aria-label={t('Result pages', 'የውጤት ገጾች')}
                    >
                        {products.prev_page_url && (
                            <Link
                                className="bc-button bc-secondary"
                                href={products.prev_page_url}
                            >
                                {t('Previous', 'ቀዳሚ')}
                            </Link>
                        )}
                        <span>
                            {products.current_page} / {products.last_page}
                        </span>
                        {products.next_page_url && (
                            <Link
                                className="bc-button bc-secondary"
                                href={products.next_page_url}
                            >
                                {t('Next', 'ቀጣይ')}
                            </Link>
                        )}
                    </nav>
                )}
            </div>
        </StoreLayout>
    );
}
