import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function animateHome(root: HTMLElement) {
    const media = gsap.matchMedia();
    media.add(
        '(prefers-reduced-motion: no-preference)',
        () => {
            const hero = root.querySelector('.bc-cinema');
            const copy = hero?.querySelector('.bc-cinema-copy');
            if (hero && copy) {
                gsap.to(copy, {
                    y: -18,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: hero,
                        start: 'top top',
                        end: 'bottom top',
                        scrub: true,
                    },
                });
            }
            for (const section of root.querySelectorAll(
                '.bc-departments, .bc-retail-shelf',
            )) {
                const cards = section.querySelectorAll(
                    '.bc-department-list > li, .bc-product-card',
                );
                if (cards.length) {
                    gsap.from(cards, {
                        y: 12,
                        duration: 0.46,
                        stagger: 0.035,
                        ease: 'power2.out',
                        clearProps: 'transform',
                        scrollTrigger: {
                            trigger: section,
                            start: 'top 90%',
                            once: true,
                        },
                    });
                }
            }
        },
        root,
    );
    return () => media.revert();
}
