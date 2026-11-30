import { Link } from '@inertiajs/react';
import { Layers3 } from 'lucide-react';
import { ProductImage, ProductPrice } from './ProductCard';
import { useStore } from './StoreLayout';
import type { Product } from './types';

interface FeaturedProps {
    product: Product;
    parts: Product[];
    title: string;
    description: string;
    weekly: boolean;
}

export function FeaturedProduct({
    product,
    parts,
    title,
    description,
    weekly,
}: FeaturedProps) {
    const { t } = useStore();
    const imageProduct = product.image
        ? product
        : parts.find((part) => part.image);
    const showContents = product.kind === 'bundle' && parts.length > 0;

    return (
        <section className="bc-feature">
            <div
                className="bc-wrap bc-feature-inner"
                data-has-visual={Boolean(imageProduct || showContents)}
            >
                <div className="bc-feature-copy">
                    <p className="bc-feature-label">
                        {weekly
                            ? t('This week’s pick', 'የዚህ ሳምንት ምርጫ')
                            : t('Featured product', 'የተመረጠ ምርት')}
                    </p>
                    <h1>{title}</h1>
                    {description && (
                        <p className="bc-feature-description">{description}</p>
                    )}
                    <div className="bc-feature-actions">
                        <ProductPrice product={product} />
                        <Link
                            className="bc-button"
                            href={'/products/' + product.slug}
                        >
                            {product.kind === 'bundle'
                                ? t('Shop the pack', 'ጥቅሉን ይመልከቱ')
                                : t('View product', 'ምርቱን ይመልከቱ')}
                        </Link>
                    </div>
                </div>
                {(imageProduct || showContents) && (
                    <div
                        className="bc-feature-stage"
                        data-contents={showContents}
                    >
                        {imageProduct && (
                            <div
                                className="bc-feature-art"
                                data-document={imageProduct.kind === 'digital'}
                            >
                                <ProductImage
                                    product={imageProduct}
                                    priority
                                    sizes="(min-width: 48rem) 42vw, 90vw"
                                />
                            </div>
                        )}
                        {showContents && (
                            <div className="bc-feature-manifest">
                                <h2>
                                    <Layers3 aria-hidden="true" />
                                    {t('Inside the pack', 'በጥቅሉ ውስጥ')}
                                </h2>
                                <ul>
                                    {parts.map((part) => (
                                        <li key={part.id}>
                                            {t(part.name, part.name_am)}
                                            {Number(part.quantity) > 1 && (
                                                <span> × {part.quantity}</span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
