import { Link } from '@inertiajs/react';
import { Download, FileText, Truck } from 'lucide-react';
import {
    AddToCart,
    Kind,
    ProductImage,
    ProductPrice,
} from '../../components/store/ProductCard';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import type { Product as CatalogProduct } from '../../components/store/types';

export default function Product({
    product: p,
    parts,
    canonical,
    files,
}: {
    product: CatalogProduct;
    parts: CatalogProduct[];
    canonical: string;
    files: string[];
}) {
    const { t, money } = useStore(),
        name = t(p.name, p.name_am),
        description = t(p.description, p.description_am);
    const d = p.details ?? {},
        currentPartsTotal = parts.reduce(
            (sum, v) => sum + v.selling_minor * (v.quantity ?? 1),
            0,
        );
    const details = [
        ['format', t('File format', 'የፋይል ዓይነት')],
        ['benefits', t('How to use it', 'አጠቃቀም')],
        ['deliverables', t('What you receive', 'የሚረከቡት')],
        ['turnaround', t('Turnaround', 'የማስረከቢያ ጊዜ')],
        ['revisions', t('Revisions', 'ማሻሻያዎች')],
        ['requirements', t('What to send us', 'ለእኛ የሚልኩት')],
    ];
    return (
        <StoreLayout
            title={name}
            description={description}
            canonical={canonical}
            image={p.image}
        >
            <div className="bc-wrap bc-page">
                <nav
                    className="bc-crumb"
                    aria-label={t('Breadcrumb', 'የገጽ መንገድ')}
                >
                    <Link href="/shop">{t('Shop', 'ሱቅ')}</Link>
                    <span aria-hidden="true">/</span>
                    <span>{name}</span>
                </nav>
                <section className="bc-product-layout">
                    <div className="bc-product-photo">
                        <ProductImage product={p} priority />
                    </div>
                    <div className="bc-product-data">
                        <Kind kind={p.kind} />
                        <h1 className="bc-page-title">{name}</h1>
                        <ProductPrice product={p} />
                        <p>{description}</p>
                        {p.kind === 'bundle' && parts.length > 0 && (
                            <div className="bc-product-notes">
                                <h2>{t('Inside the pack', 'በጥቅሉ ውስጥ')}</h2>
                                <ul>
                                    {parts.map((v) => (
                                        <li key={v.id}>
                                            {v.quantity} ×{' '}
                                            <Link
                                                href={'/products/' + v.slug}
                                                className="bc-text-link"
                                            >
                                                {t(v.name, v.name_am)}
                                            </Link>{' '}
                                            · {money(v.selling_minor)}
                                        </li>
                                    ))}
                                </ul>
                                {currentPartsTotal > p.selling_minor && (
                                    <p className="bc-small">
                                        {t('Save', 'የሚቆጥቡት')}{' '}
                                        {money(
                                            currentPartsTotal - p.selling_minor,
                                        )}{' '}
                                        {t(
                                            'compared with buying these items separately.',
                                            'ምርቶቹን ለየብቻ ከመግዛት አንጻር።',
                                        )}
                                    </p>
                                )}
                            </div>
                        )}
                        {p.kind === 'physical' && (
                            <p className="bc-kind">
                                <Truck size={16} />
                                {p.stock > 0
                                    ? t(
                                          'In stock · Delivery fee shown at checkout',
                                          'በክምችት አለ · የማድረሻ ዋጋ ከክፍያ በፊት ይታያል',
                                      )
                                    : t('Out of stock', 'በክምችት የለም')}
                            </p>
                        )}
                        {(p.kind === 'digital' ||
                            parts.some((v) => v.kind === 'digital')) && (
                            <p className="bc-kind">
                                <Download size={16} />
                                {t(
                                    'Private download after verified payment',
                                    'ክፍያ ከተረጋገጠ በኋላ የግል ማውረጃ',
                                )}
                            </p>
                        )}
                        <AddToCart product={p} />
                        {p.kind === 'digital' && (
                            <div className="bc-product-notes">
                                <h2>{t('Included files', 'የተካተቱ ፋይሎች')}</h2>
                                {files.map((s) => (
                                    <span className="bc-kind" key={s}>
                                        <FileText size={16} />
                                        {s}
                                    </span>
                                ))}
                            </div>
                        )}
                        {details.some(([k]) => d[k]) && (
                            <dl className="bc-product-notes">
                                {details
                                    .filter(([k]) => d[k])
                                    .map(([k, label]) => (
                                        <div key={k}>
                                            <dt>{label}</dt>
                                            <dd>{t(d[k], d[k + '_am'])}</dd>
                                        </div>
                                    ))}
                            </dl>
                        )}
                        {p.kind === 'service' && (
                            <Link href="/contact" className="bc-text-link">
                                {t(
                                    'Ask about this service',
                                    'ስለዚህ አገልግሎት ይጠይቁ',
                                )}
                            </Link>
                        )}
                    </div>
                </section>
            </div>
        </StoreLayout>
    );
}
