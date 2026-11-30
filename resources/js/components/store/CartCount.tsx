import { useEffect, useRef } from 'react';

// The browser remembers the previous page's count when Inertia remounts a layout.
let lastObservedCount: number | undefined;

export function CartCount({ count }: { count: number }) {
    const badge = useRef<HTMLElement>(null);
    useEffect(() => {
        const increased = lastObservedCount !== undefined && count > lastObservedCount;
        lastObservedCount = count;
        if (increased && badge.current) badge.current.dataset.added = 'true';
    }, [count]);
    return <b key={count} ref={badge} onAnimationEnd={event => { delete event.currentTarget.dataset.added; }}>{count}</b>;
}
