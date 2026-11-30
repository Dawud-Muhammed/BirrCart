import { useStore } from './StoreLayout';
import type { ReactNode } from 'react';

interface Totals {
    subtotal_minor: number;
    discount_minor: number;
    delivery_minor: number;
    total_minor: number;
}
export function OrderSummary({
    values,
    deliveryPending = false,
    children,
}: {
    values: Totals;
    deliveryPending?: boolean;
    children?: ReactNode;
}) {
    const { t, money } = useStore();
    return (
        <aside className="bc-summary">
            <h2>{t('Order summary', 'የትዕዛዝ ማጠቃለያ')}</h2>
            <div className="bc-amount-line">
                <span>{t('Subtotal', 'ንዑስ ድምር')}</span>
                <span>{money(values.subtotal_minor)}</span>
            </div>
            {values.discount_minor > 0 && (
                <div className="bc-amount-line">
                    <span>{t('Discount', 'ቅናሽ')}</span>
                    <span>− {money(values.discount_minor)}</span>
                </div>
            )}
            <div className="bc-amount-line">
                <span>{t('Delivery', 'ማድረሻ')}</span>
                <span>
                    {deliveryPending
                        ? t('Select an area', 'አካባቢ ይምረጡ')
                        : money(values.delivery_minor)}
                </span>
            </div>
            <div className="bc-amount-line bc-total">
                <span>
                    {deliveryPending
                        ? t('Before delivery', 'ከማድረሻ በፊት')
                        : t('Total', 'ጠቅላላ')}
                </span>
                <span>
                    {money(
                        deliveryPending
                            ? values.subtotal_minor - values.discount_minor
                            : values.total_minor,
                    )}
                </span>
            </div>
            {children}
        </aside>
    );
}
