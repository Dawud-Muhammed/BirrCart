import { Link } from '@inertiajs/react';
import { ChevronRight, Download, FileText, Truck } from 'lucide-react';
import {
    AddToCart,
    Kind,
    ProductImage,
    ProductPrice,
} from '../../components/store/ProductCard';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';
import { Price } from '../../components/store/system';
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
    const { t } = useStore();
    const name = t(p.name, p.name_am);
    const description = t(p.description, p.description_am);
    const fields = p.details ?? {};
    const fileCounts = new Map<string, number>();
    for (const file of files)
        fileCounts.set(file, (fileCounts.get(file) ?? 0) + 1);
    const partsTotal = parts.reduce(
        (sum, item) => sum + item.selling_minor * (item.quantity ?? 1),
        0,
    );
    const details = [
        ['format', t('File format', 'የፋይል ዓይነት')],
        ['benefits', t('How to use it', 'አጠቃቀም')],
        ['deliverables', t('What you receive', 'የሚረከቡት')],
        ['turnaround', t('Delivery time', 'የማስረከቢያ ጊዜ')],
        ['revisions', t('Revisions', 'ማሻሻያዎች')],
        ['requirements', t('What to send us', 'ለእኛ የሚልኩት')],
    ].filter(([key]) => {
        const value = t(fields[key] ?? '', fields[key + '_am']);
        return Boolean(value && value.trim() !== description?.trim());
    });
    const collection =
        p.kind === 'digital'
            ? {
                  url: '/digital-products',
                  title: t('Digital products', 'ዲጂታል ምርቶች'),
              }
            : p.kind === 'service'
              ? { url: '/services', title: t('Services', 'አገልግሎቶች') }
              : { url: '/shop', title: t('Shop', 'ሱቅ') };
    return (
        <StoreLayout
            title={name}
            description={description}
            canonical={canonical}
            image={p.image ?? undefined}
        >
            <div className="bc-wrap bc-detail">
                <nav
                    className="bc-detail-crumb"
                    aria-label={t('Breadcrumb', 'የገጽ መንገድ')}
                >
                    <Link href={collection.url}>{collection.title}</Link>
                    <ChevronRight aria-hidden="true" />
                    <span aria-current="page">{name}</span>
                </nav>
                <article className="bc-detail-layout">
                    <figure
                        className={
                            p.kind === 'digital'
                                ? 'bc-detail-art bc-document-cover'
                                : 'bc-detail-art'
                        }
                    >
                        <ProductImage product={p} priority />
                    </figure>
                    <div className="bc-detail-copy">
                        <Kind kind={p.kind} />
                        <h1 className="bc-detail-title">{name}</h1>
                        <ProductPrice product={p} />
                        {description && (
                            <p className="bc-detail-description">
                                {description}
                            </p>
                        )}
                        {p.kind === 'digital' && fileCounts.size > 0 && (
                            <section className="bc-detail-inclusions">
                                <h2>{t('Included files', 'የተካተቱ ፋይሎች')}</h2>
                                <ul>
                                    {Array.from(fileCounts, ([file, count]) => (
                                        <li key={file}>
                                            <FileText aria-hidden="true" />
                                            <span>{file}</span>
                                            {count > 1 && (
                                                <small>
                                                    {count} {t('files', 'ፋይሎች')}
                                                </small>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                        {p.kind === 'bundle' && parts.length > 0 && (
                            <section className="bc-detail-inclusions">
                                <h2>{t('Inside the pack', 'በጥቅሉ ውስጥ')}</h2>
                                <ul>
                                    {parts.map((item) => (
                                        <li
                                            key={item.id}
                                            className="bc-detail-part"
                                        >
                                            <span>
                                                {item.quantity} ×{' '}
                                                <Link
                                                    className="bc-text-link"
                                                    href={
                                                        '/products/' + item.slug
                                                    }
                                                >
                                                    {t(item.name, item.name_am)}
                                                </Link>
                                            </span>
                                            <Price minor={item.selling_minor} />
                                        </li>
                                    ))}
                                </ul>
                                {partsTotal > p.selling_minor && (
                                    <p className="bc-small">
                                        {t('Save', 'የሚቆጥቡት')}{' '}
                                        <Price
                                            minor={partsTotal - p.selling_minor}
                                        />{' '}
                                        {t(
                                            'compared with buying these items separately.',
                                            'ምርቶቹን ለየብቻ ከመግዛት አንጻር።',
                                        )}
                                    </p>
                                )}
                            </section>
                        )}
                        <div className="bc-detail-buy">
                            <AddToCart product={p} />
                            {p.kind === 'physical' && (
                                <p className="bc-detail-delivery">
                                    <Truck aria-hidden="true" />
                                    {p.stock > 0
                                        ? t(
                                              'In stock. Check delivery cost at checkout.',
                                              'በክምችት አለ። የማድረሻ ዋጋው ሲያዙ ይታያል።',
                                          )
                                        : t('Out of stock', 'በክምችት የለም')}
                                </p>
                            )}
                            {(p.kind === 'digital' ||
                                parts.some((v) => v.kind === 'digital')) && (
                                <p className="bc-detail-delivery">
                                    <Download aria-hidden="true" />
                                    {t(
                                        'Download your files once payment is confirmed.',
                                        'ክፍያዎ ሲረጋገጥ ፋይሎችዎን ያውርዱ።',
                                    )}
                                </p>
                            )}
                        </div>
                        {details.length > 0 && (
                            <dl className="bc-detail-facts">
                                {details.map(([key, label]) => (
                                    <div key={key}>
                                        <dt>{label}</dt>
                                        <dd>
                                            {t(
                                                fields[key],
                                                fields[key + '_am'],
                                            )}
                                        </dd>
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
                </article>
            </div>
        </StoreLayout>
    );
}
