export function formatMoney(minor: number, lang: string) {
    const amharic = lang === 'am';
    const formatted = new Intl.NumberFormat(amharic ? 'am-ET' : 'en-ET', {
        minimumFractionDigits: minor % 100 ? 2 : 0,
        maximumFractionDigits: 2,
    }).format(minor / 100);
    return formatted + (amharic ? ' ብር' : ' ETB');
}

export function formatAddis(value: string, lang: string) {
    const iso = value.trim().replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00');
    const stamp = new Date(/[Zz]|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + 'Z');
    if (Number.isNaN(stamp.valueOf())) return value;
    return new Intl.DateTimeFormat(lang === 'am' ? 'am-ET-u-ca-gregory' : 'en-GB', {
        timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium', timeStyle: 'short',
    }).format(stamp);
}
