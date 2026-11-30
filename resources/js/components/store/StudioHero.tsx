import { Link } from '@inertiajs/react';
import * as Dialog from '@radix-ui/react-dialog';
import { Box, Pause, Play, ShoppingBag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ProductImage, ProductPrice } from './ProductCard';
import { useStore } from './StoreLayout';
import type StudioPackScene from './StudioPackScene';
import type { Product } from './types';

const cinema = '/images/store/cinema/studio-notes';
const portrait =
    '(max-width: 42rem), (max-width: 64rem) and (orientation: portrait)';

function PackScene({ close }: { close: () => void }) {
    const { lang, t } = useStore();
    const [Scene, setScene] = useState<typeof StudioPackScene>();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let mounted = true;
        import('./StudioPackScene').then(
            ({ default: component }) => {
                if (mounted) setScene(() => component);
            },
            () => {
                if (mounted) setFailed(true);
            },
        );
        return () => {
            mounted = false;
        };
    }, []);

    return Scene ? (
        <Scene lang={lang === 'am' ? 'am' : 'en'} onClose={close} />
    ) : (
        <div className="bc-scene-placeholder">
            <p role="status">
                {failed
                    ? t('The 3D view could not load.', 'የ3D እይታው ሊጫን አልቻለም።')
                    : t('Opening the 3D view…', 'የ3D እይታ እየተከፈተ ነው…')}
            </p>
            <Dialog.Close type="button" className="bc-button">
                <X aria-hidden="true" />
                {t('Close', 'ዝጋ')}
            </Dialog.Close>
        </div>
    );
}

function StudioPoster() {
    return (
        <picture className="bc-offer-exposure">
            <source
                media={portrait}
                type="image/avif"
                srcSet={
                    cinema +
                    '-phone-480.avif 480w, ' +
                    cinema +
                    '-phone-800.avif 800w'
                }
                sizes="100vw"
            />
            <source
                media={portrait}
                type="image/webp"
                srcSet={
                    cinema +
                    '-phone-480.webp 480w, ' +
                    cinema +
                    '-phone-800.webp 800w'
                }
                sizes="100vw"
            />
            <source
                type="image/avif"
                srcSet={
                    cinema + '-720.avif 720w, ' + cinema + '-1440.avif 1440w'
                }
                sizes="100vw"
            />
            <img
                src={cinema + '-1440.webp'}
                srcSet={
                    cinema + '-720.webp 720w, ' + cinema + '-1440.webp 1440w'
                }
                sizes="100vw"
                width={1440}
                height={810}
                fetchPriority="high"
                alt=""
            />
        </picture>
    );
}

export function StudioHero({
    product,
    title,
    description,
    weekly,
}: {
    product: Product;
    title: string;
    description: string;
    weekly: boolean;
}) {
    const { t } = useStore();
    const artDirected =
        product.slug === 'studio-desk-pack' &&
        product.image === '/images/store/studio-desk-pack.webp';
    const [sceneOpen, setSceneOpen] = useState(false);
    const [film, setFilm] = useState<
        'poster' | 'playing' | 'paused' | 'ended' | 'error'
    >('poster');
    const video = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const player = video.current;
        if (!player) return;
        const visibility = () => {
            if (document.hidden) player.pause();
        };
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) player.pause();
        });
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const preference = () => {
            if (motion.matches) player.pause();
        };
        observer.observe(player);
        document.addEventListener('visibilitychange', visibility);
        motion.addEventListener('change', preference);
        return () => {
            document.removeEventListener('visibilitychange', visibility);
            motion.removeEventListener('change', preference);
            observer.disconnect();
            player.pause();
        };
    }, [artDirected]);

    function toggleFilm() {
        const player = video.current;
        if (!player) return;
        if (!player.paused) {
            player.pause();
            return;
        }
        if (!player.getAttribute('src') || film === 'error') {
            player.src =
                cinema +
                (matchMedia(portrait).matches
                    ? '-film-phone.mp4'
                    : '-film.mp4');
        }
        if (player.ended) player.currentTime = 0;
        void player.play().catch((error: unknown) => {
            if (error instanceof DOMException && error.name === 'AbortError')
                return;
            setFilm('error');
        });
    }

    return (
        <section
            className={
                'bc-offer bc-cinema' +
                (artDirected ? ' bc-cinema-studio' : ' bc-cinema-product')
            }
        >
            <figure className="bc-cinema-backdrop" aria-hidden="true">
                {artDirected ? (
                    <>
                        <StudioPoster />
                        <video
                            ref={video}
                            id="bc-studio-film"
                            muted
                            playsInline
                            preload="none"
                            tabIndex={-1}
                            data-visible={
                                film === 'playing' || film === 'paused'
                            }
                            onPlaying={() => setFilm('playing')}
                            onPause={() =>
                                setFilm((previous) =>
                                    previous === 'playing'
                                        ? 'paused'
                                        : previous,
                                )
                            }
                            onEnded={() => setFilm('ended')}
                            onError={() => setFilm('error')}
                        />
                    </>
                ) : (
                    <div className="bc-offer-exposure">
                        <ProductImage
                            product={product}
                            priority
                            decorative
                            sizes="(max-width: 42rem) 100vw, 55vw"
                        />
                    </div>
                )}
            </figure>
            <div className="bc-cinema-scrim" aria-hidden="true" />
            <div className="bc-wrap bc-cinema-inner">
                <div className="bc-cinema-copy">
                    <p className="bc-cinema-kicker">
                        {weekly
                            ? t('This week’s pick', 'የዚህ ሳምንት ምርጫ')
                            : t('Featured product', 'የተመረጠ ምርት')}
                    </p>
                    <h1>{title}</h1>
                    {description && (
                        <p className="bc-cinema-description">{description}</p>
                    )}
                    <div className="bc-cinema-buy">
                        <Link
                            className="bc-button"
                            href={'/products/' + product.slug}
                        >
                            <ShoppingBag aria-hidden="true" />
                            {product.kind === 'bundle'
                                ? t('Shop the pack', 'ጥቅሉን ይመልከቱ')
                                : t('View product', 'ምርቱን ይመልከቱ')}
                        </Link>
                        <ProductPrice product={product} />
                    </div>
                </div>
                {artDirected && (
                    <div className="bc-cinema-tools">
                        <noscript>
                            <a
                                className="bc-native-film bc-film-wide"
                                href={cinema + '-film.mp4'}
                            >
                                <Play aria-hidden="true" />
                                {t('Play film', 'ፊልሙን ይመልከቱ')}
                            </a>
                            <a
                                className="bc-native-film bc-film-portrait"
                                href={cinema + '-film-phone.mp4'}
                            >
                                <Play aria-hidden="true" />
                                {t('Play film', 'ፊልሙን ይመልከቱ')}
                            </a>
                        </noscript>
                        <button
                            type="button"
                            aria-controls="bc-studio-film"
                            onClick={toggleFilm}
                        >
                            {film === 'playing' ? (
                                <Pause aria-hidden="true" />
                            ) : (
                                <Play aria-hidden="true" />
                            )}
                            {film === 'playing'
                                ? t('Pause film', 'ፊልሙን አቁም')
                                : film === 'ended'
                                  ? t('Replay film', 'ፊልሙን ደግመው ይመልከቱ')
                                  : t('Play film', 'ፊልሙን ይመልከቱ')}
                        </button>
                        <Dialog.Root
                            open={sceneOpen}
                            onOpenChange={(open) => {
                                if (open) video.current?.pause();
                                setSceneOpen(open);
                            }}
                        >
                            <Dialog.Trigger asChild>
                                <button type="button">
                                    <Box aria-hidden="true" />
                                    {t('View in 3D', 'በ3D ይመልከቱ')}
                                </button>
                            </Dialog.Trigger>
                            <Dialog.Portal>
                                <Dialog.Overlay className="bc-cinema-modal-shade" />
                                <Dialog.Content
                                    className="bc-cinema-dialog"
                                    aria-describedby={undefined}
                                >
                                    <Dialog.Title>{title}</Dialog.Title>
                                    {sceneOpen && (
                                        <PackScene
                                            close={() => setSceneOpen(false)}
                                        />
                                    )}
                                </Dialog.Content>
                            </Dialog.Portal>
                        </Dialog.Root>
                        {film === 'error' && (
                            <p role="status">
                                {t(
                                    'The film could not load.',
                                    'ፊልሙ ሊጫን አልቻለም።',
                                )}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
