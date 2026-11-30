import { usePage } from '@inertiajs/react';

export function useValidationText() {
    const { locale, validationTranslations } = usePage<{
        locale: string;
        validationTranslations?: Record<string, string>;
    }>().props;
    return (message: string) => {
        if (!validationTranslations) return message;
        if (locale === 'am') return validationTranslations[message] ?? message;
        return Object.entries(validationTranslations).find(([, amharic]) => amharic === message)?.[0] ?? message;
    };
}
