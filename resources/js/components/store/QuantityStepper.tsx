import { Minus, Plus } from 'lucide-react';
import { useStore } from './StoreLayout';

export function QuantityStepper({ value, onChange, label, min = 1, max = 99, disabled = false }: {
    value: number; onChange: (value: number) => void; label: string; min?: number; max?: number; disabled?: boolean;
}) {
    const { t } = useStore();
    return <div className="bc-stepper" role="group" aria-label={label}>
        <button type="button" disabled={disabled || value <= min} aria-label={t('Decrease quantity of ', 'አሳንስ ') + label} onClick={() => onChange(value - 1)}><Minus aria-hidden="true" /></button>
        <output>{value}</output>
        <button type="button" disabled={disabled || value >= max} aria-label={t('Increase quantity of ', 'ጨምር ') + label} onClick={() => onChange(value + 1)}><Plus aria-hidden="true" /></button>
    </div>;
}
