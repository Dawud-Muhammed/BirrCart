import type { ReactNode } from 'react';
import { useStore } from './StoreLayout';
export { formatMoney, formatAddis } from './format';

export { StatusPill, EventLabel } from './Status';
export { QuantityStepper } from './QuantityStepper';

export function PageHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
    return <div className="bc-page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

export function SectionHeader({ title, action }: { title: ReactNode; action?: ReactNode }) {
    return <div className="bc-section-heading"><h2>{title}</h2>{action}</div>;
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return <div className="bc-empty-state"><div>{children}</div>{action}</div>;
}

export function Timeline({ children }: { children: ReactNode }) {
    return <ol className="bc-timeline">{children}</ol>;
}

export function Price({ minor }: { minor: number }) {
    const { money } = useStore();
    return <span className="bc-money">{money(minor)}</span>;
}
