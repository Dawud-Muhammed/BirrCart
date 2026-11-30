import type { HTMLAttributes } from 'react';
import { useAccountText } from '@/locales/account';
import { cn } from '@/lib/utils';

export default function InputError({
    message,
    className = '',
    ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string }) {
    const msg = useAccountText();
    return message ? (
        <p
            role="alert"
            {...props}
            className={cn('text-sm text-destructive', className)}
        >
            {msg(message)}
        </p>
    ) : null;
}
