import "../../../css/purchase.css";
import { useStore } from "./StoreLayout";
import type { ReactNode } from "react";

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
        <aside className="bc-summary bc-purchase-summary">
            <h2>{t("Order summary", "የትዕዛዝ ማጠቃለያ")}</h2>
            <dl className="bc-receipt-totals">
                <div className="bc-amount-line">
                    <dt>{t("Subtotal", "ንዑስ ድምር")}</dt>
                    <dd>{money(values.subtotal_minor)}</dd>
                </div>
                {values.discount_minor > 0 && (
                    <div className="bc-amount-line">
                        <dt>{t("Discount", "ቅናሽ")}</dt>
                        <dd>− {money(values.discount_minor)}</dd>
                    </div>
                )}
                <div className="bc-amount-line">
                    <dt>{t("Delivery", "ማድረሻ")}</dt>
                    <dd>
                        {deliveryPending
                            ? t("Select an area", "አካባቢ ይምረጡ")
                            : money(values.delivery_minor)}
                    </dd>
                </div>
                <div className="bc-amount-line bc-total">
                    <dt>
                        {deliveryPending ? t("Before delivery", "ከማድረሻ በፊት") : t("Total", "ጠቅላላ")}
                    </dt>
                    <dd>
                        {money(
                            deliveryPending
                                ? values.subtotal_minor - values.discount_minor
                                : values.total_minor,
                        )}
                    </dd>
                </div>
            </dl>
            {children}
        </aside>
    );
}
