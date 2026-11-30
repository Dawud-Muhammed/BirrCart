import { router } from '@inertiajs/react';
import { animate } from 'motion/mini';

export function initializeStoreTransitions() {
    let previousPath = window.location.pathname;
    let frame = 0;
    let entrance: ReturnType<typeof animate> | undefined;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');

    const stop = () => {
        cancelAnimationFrame(frame);
        entrance?.cancel();
    };
    const unsubscribe = router.on('navigate', ({ detail }) => {
        const path = new URL(detail.page.url, window.location.href).pathname;
        if (path === previousPath) return;
        previousPath = path;
        stop();
        if (preference.matches) return;
        frame = requestAnimationFrame(() => {
            const main = document.getElementById('main-store');
            if (main && !preference.matches) {
                entrance = animate(main, { opacity: [0.88, 1], transform: ['translateY(4px)', 'none'] }, {
                    duration: 0.2, ease: 'easeOut',
                });
            }
        });
    });
    preference.addEventListener('change', stop);
    return () => {
        unsubscribe();
        preference.removeEventListener('change', stop);
        stop();
    };
}
