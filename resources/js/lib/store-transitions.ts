import { router } from '@inertiajs/react';
import { animate } from 'motion/mini';

const entrances = [
    '.bc-section-heading',
    '.bc-page-heading',
    '.bc-department-list > li',
    '.bc-product-card',
    '.bc-spotlight',
    '.bc-detail-inclusions',
    '.bc-detail-facts',
    '.bc-account-order',
    '.bc-timeline > li',
    '.bc-stat',
    '.bc-reading-page h2',
    '.bc-card',
    '.bc-summary',
    '.bc-panel',
    '.ops-panel',
].join(',');

export function initializeStoreTransitions() {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let previousPath = window.location.pathname;
    let frame = 0;
    let entrance: ReturnType<typeof animate> | undefined;
    let observer: IntersectionObserver | undefined;

    const stop = () => {
        cancelAnimationFrame(frame);
        observer?.disconnect();
        entrance?.cancel();
    };

    const watchPage = (changePage: boolean) => {
        stop();
        if (preference.matches) return;
        frame = requestAnimationFrame(() => {
            const main = document.getElementById('main-store');
            if (!main || preference.matches) return;
            if (changePage) {
                entrance = animate(
                    main,
                    {
                        opacity: [0.92, 1],
                        transform: ['translateY(4px)', 'none'],
                    },
                    {
                        duration: 0.2,
                        ease: 'easeOut',
                    },
                );
            }
            if (!('IntersectionObserver' in window)) return;
            observer = new IntersectionObserver((entries, watching) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    // Keep the initial viewport still. Content below it gets one entrance on scroll.
                    if (
                        entry.target instanceof HTMLElement &&
                        entry.target.dataset.scrollEntrance === 'ready'
                    ) {
                        entry.target.dataset.scrollEntrance = 'shown';
                        watching.unobserve(entry.target);
                    }
                }
            });
            for (const card of main.querySelectorAll<HTMLElement>(entrances)) {
                if (
                    card.dataset.scrollEntrance === 'shown' ||
                    card.getBoundingClientRect().top < window.innerHeight
                )
                    continue;
                card.dataset.scrollEntrance = 'ready';
                observer.observe(card);
            }
        });
    };

    const ready = () => watchPage(false);
    ready();
    document.addEventListener('DOMContentLoaded', ready, { once: true });
    preference.addEventListener('change', ready);
    const unsubscribe = router.on('navigate', ({ detail }) => {
        const path = new URL(detail.page.url, window.location.href).pathname;
        watchPage(path !== previousPath);
        previousPath = path;
    });

    return () => {
        unsubscribe();
        document.removeEventListener('DOMContentLoaded', ready);
        preference.removeEventListener('change', ready);
        stop();
    };
}
