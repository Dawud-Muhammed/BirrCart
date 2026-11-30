import { Canvas, extend, useLoader, useThree } from '@react-three/fiber';
import { ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import {
    Component,
    Suspense,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import {
    LatheGeometry,
    PerspectiveCamera,
    PlaneGeometry,
    SRGBColorSpace,
    TextureLoader,
    Vector2,
} from 'three';
import type { Texture } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import './studio-pack-scene.css';

const packPhoto = '/images/store/studio-desk-pack.webp';
const initialAngle = -0.17;
const turn = Math.PI / 8;
const RoundedBox = extend(RoundedBoxGeometry);
type Coordinates = [number, number, number];
type PhotoCorners = readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
];

// Clockwise from the top left in the original 960 × 720 catalog photograph.
const notebookFace: PhotoCorners = [81, 74, 432, 52, 431, 532, 81, 546];
const previewFace: PhotoCorners = [487, 339, 887, 356, 839, 644, 436, 616];

function PhotographicFace({
    texture,
    corners,
    width,
    height,
    z,
}: {
    texture: Texture;
    corners: PhotoCorners;
    width: number;
    height: number;
    z: number;
}) {
    const geometry = useMemo(() => {
        const face = new PlaneGeometry(width, height);
        const uv = face.getAttribute('uv');
        // PlaneGeometry stores the top row first, then the bottom row.
        [0, 1, 3, 2].forEach((corner, vertex) => {
            uv.setXY(
                vertex,
                corners[corner * 2] / 960,
                1 - corners[corner * 2 + 1] / 720,
            );
        });
        return face;
    }, [corners, height, width]);
    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <mesh geometry={geometry} position={[0, 0, z]} receiveShadow>
            <meshStandardMaterial map={texture} roughness={0.87} />
        </mesh>
    );
}

function Block({
    size,
    position,
    color,
    radius = 0.012,
}: {
    size: Coordinates;
    position: Coordinates;
    color: number;
    radius?: number;
}) {
    return (
        <mesh position={position} castShadow receiveShadow>
            <RoundedBox args={[...size, 2, radius]} />
            <meshStandardMaterial color={color} roughness={0.82} />
        </mesh>
    );
}

// Fine page edges on the two visible cuts of the book block, in one draw call.
const pageEdges = new Float32Array(
    Array.from({ length: 15 }, (_, i) => {
        const z = (i - 7) * 0.01;
        return [
            0.651,
            -0.987,
            z,
            0.651,
            0.987,
            z,
            -0.64,
            0.991,
            z,
            0.649,
            0.991,
            z,
        ];
    }).flat(),
);

function Plinth({ texture }: { texture: Texture }) {
    const geometry = useMemo(() => {
        const profile = [
            new Vector2(0, -0.105),
            new Vector2(1.76, -0.105),
            new Vector2(1.805, -0.088),
            new Vector2(1.828, 0.082),
            new Vector2(1.817, 0.105),
            new Vector2(1.795, 0.111),
            new Vector2(0, 0.111),
        ];
        const stone = new LatheGeometry(profile, 72);
        const positions = stone.getAttribute('position');
        const uv = stone.getAttribute('uv');
        // Sample the warm stone below the notebook in the same catalog photo.
        for (let i = 0; i < uv.count; i++) {
            uv.setXY(
                i,
                (158 + positions.getX(i) * 51) / 960,
                1 - (635 + positions.getZ(i) * 9) / 720,
            );
        }
        return stone;
    }, []);
    useEffect(() => () => geometry.dispose(), [geometry]);
    return (
        <mesh geometry={geometry} position={[0, -1.132, 0]} receiveShadow>
            <meshStandardMaterial
                map={texture}
                color={0xe6d7c1}
                roughness={0.88}
            />
        </mesh>
    );
}

function StudioPack({
    angle,
    onReady,
}: {
    angle: number;
    onReady: () => void;
}) {
    const texture = useLoader(TextureLoader, packPhoto);
    useLayoutEffect(() => {
        texture.colorSpace = SRGBColorSpace;
        texture.needsUpdate = true;
    }, [texture]);
    useEffect(onReady, [onReady]);

    return (
        <>
            <Plinth texture={texture} />
            <group rotation={[0, angle, 0]}>
                <group
                    position={[-0.56, -0.002, -0.12]}
                    rotation={[0, -0.12, 0]}
                >
                    <Block
                        size={[1.355, 2.04, 0.035]}
                        position={[0, 0, -0.101]}
                        color={0x163b29}
                    />
                    <Block
                        size={[1.3, 1.98, 0.166]}
                        position={[0, 0, 0]}
                        color={0xf0dfb7}
                    />
                    <lineSegments>
                        <bufferGeometry>
                            <bufferAttribute
                                attach="attributes-position"
                                args={[pageEdges, 3]}
                            />
                        </bufferGeometry>
                        <lineBasicMaterial
                            color={0xbcae8c}
                            transparent
                            opacity={0.55}
                        />
                    </lineSegments>
                    <Block
                        size={[1.355, 2.04, 0.035]}
                        position={[0, 0, 0.101]}
                        color={0x143a24}
                    />
                    <Block
                        size={[0.08, 2.04, 0.234]}
                        position={[-0.666, 0, 0]}
                        color={0x193c28}
                        radius={0.032}
                    />
                    <PhotographicFace
                        texture={texture}
                        corners={notebookFace}
                        width={1.322}
                        height={2.01}
                        z={0.119}
                    />
                </group>
                <group position={[0.68, -0.532, 0.48]} rotation={[0, 0.08, 0]}>
                    <group position={[0, 0, -0.238]} rotation={[0.24, 0, 0]}>
                        <Block
                            size={[1.368, 1.005, 0.008]}
                            position={[0, 0, 0]}
                            color={0xd7c9ac}
                            radius={0.003}
                        />
                    </group>
                    <group rotation={[-0.24, 0, 0]}>
                        <Block
                            size={[1.37, 1.005, 0.015]}
                            position={[0, 0, 0]}
                            color={0xf0e5c9}
                            radius={0.004}
                        />
                        <PhotographicFace
                            texture={texture}
                            corners={previewFace}
                            width={1.367}
                            height={1.001}
                            z={0.008}
                        />
                    </group>
                </group>
            </group>
        </>
    );
}

function FitCamera({ onContextLost }: { onContextLost: () => void }) {
    const { camera, gl, size, invalidate } = useThree();
    useLayoutEffect(() => {
        if (!(camera instanceof PerspectiveCamera)) return;
        const aspect = size.width / Math.max(1, size.height);
        const distance =
            Math.max(1.56, 2.11 / aspect) /
            Math.tan((camera.fov * Math.PI) / 360);
        camera.position.set(0, distance * 0.23, distance);
        camera.lookAt(0, -0.18, 0);
        camera.updateProjectionMatrix();
        invalidate();
    }, [camera, invalidate, size.height, size.width]);
    useEffect(() => {
        const canvas = gl.domElement;
        canvas.addEventListener('webglcontextlost', onContextLost);
        return () =>
            canvas.removeEventListener('webglcontextlost', onContextLost);
    }, [gl, onContextLost]);
    return null;
}

class PreviewBoundary extends Component<
    { children: ReactNode; onError: () => void },
    { failed: boolean }
> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        this.props.onError();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

function supportsRenderer(): boolean {
    try {
        const context = document.createElement('canvas').getContext('webgl2');
        if (!context) return false;
        context.getExtension('WEBGL_lose_context')?.loseContext();
        return true;
    } catch {
        return false;
    }
}

export default function StudioPackScene({
    lang,
    onClose,
}: {
    lang: 'en' | 'am';
    onClose: () => void;
}) {
    const [supported, setSupported] = useState(supportsRenderer);
    const [ready, setReady] = useState(false);
    const [angle, setAngle] = useState(initialAngle);
    const drag = useRef<{ pointer: number; x: number; angle: number } | null>(
        null,
    );
    const hintId = useId();
    const loaded = useCallback(() => setReady(true), []);
    const failed = useCallback(() => setSupported(false), []);
    const available = supported && ready;
    const am = lang === 'am';

    const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Home') setAngle(initialAngle);
        else if (event.key === 'ArrowLeft') setAngle((value) => value - turn);
        else if (event.key === 'ArrowRight') setAngle((value) => value + turn);
        else return;
        event.preventDefault();
    };
    const beginDrag = (event: PointerEvent<HTMLDivElement>) => {
        if (!available || !event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, angle };
    };
    const move = (event: PointerEvent<HTMLDivElement>) => {
        const start = drag.current;
        if (start?.pointer !== event.pointerId) return;
        const width = Math.max(1, event.currentTarget.clientWidth);
        setAngle(
            start.angle + ((event.clientX - start.x) / width) * Math.PI * 2,
        );
    };

    return (
        <div className="bc-pack-scene">
            <div className="bc-pack-stage-wrap">
                <div
                    className="bc-pack-stage"
                    data-interactive={available}
                    role="group"
                    aria-label={
                        am
                            ? 'የስቱዲዮ ማስታወሻ ደብተርና የሳምንት እቅድ'
                            : 'Studio Notes and a printed Weekly Planner preview'
                    }
                    aria-describedby={hintId}
                    tabIndex={available ? 0 : -1}
                    onKeyDown={available ? keyDown : undefined}
                    onPointerDown={beginDrag}
                    onPointerMove={move}
                    onLostPointerCapture={() => {
                        drag.current = null;
                    }}
                >
                    {supported && (
                        <PreviewBoundary onError={failed}>
                            <Canvas
                                frameloop="demand"
                                shadows
                                dpr={[1, 1.6]}
                                camera={{ fov: 36, near: 0.1, far: 40 }}
                                gl={{
                                    alpha: true,
                                    antialias: true,
                                    powerPreference: 'low-power',
                                }}
                                style={{ position: 'absolute', inset: 0 }}
                                aria-hidden="true"
                            >
                                <FitCamera onContextLost={failed} />
                                <hemisphereLight
                                    args={[0xfff5de, 0x7e9587, 2.0]}
                                />
                                <directionalLight
                                    position={[-3, 5, 4]}
                                    intensity={2.5}
                                    color={0xffe3b3}
                                    castShadow
                                    shadow-mapSize-width={768}
                                    shadow-mapSize-height={768}
                                    shadow-normalBias={0.012}
                                    shadow-bias={-0.0002}
                                    shadow-camera-left={-2.3}
                                    shadow-camera-right={2.3}
                                    shadow-camera-top={2.0}
                                    shadow-camera-bottom={-2.0}
                                />
                                <directionalLight
                                    position={[3, 2, -3]}
                                    intensity={1.3}
                                    color={0xc7eddd}
                                />
                                <Suspense fallback={null}>
                                    <StudioPack
                                        angle={angle}
                                        onReady={loaded}
                                    />
                                </Suspense>
                                <mesh
                                    rotation={[-Math.PI / 2, 0, 0]}
                                    position={[0, -1.238, 0]}
                                    receiveShadow
                                >
                                    <planeGeometry args={[20, 20]} />
                                    <shadowMaterial
                                        transparent
                                        opacity={0.27}
                                    />
                                </mesh>
                            </Canvas>
                        </PreviewBoundary>
                    )}
                    {!available && (
                        <img
                            className="bc-pack-stage-poster"
                            src={packPhoto}
                            alt=""
                            draggable="false"
                        />
                    )}
                </div>
                <button
                    className="bc-pack-close"
                    type="button"
                    onClick={onClose}
                    aria-label={am ? 'ዝጋ' : 'Close'}
                >
                    <X aria-hidden="true" />
                </button>
            </div>
            <p id={hintId} className="bc-pack-hint" role="status">
                {available
                    ? am
                        ? 'ለማዞር ይጎትቱ ወይም የግራና የቀኝ ቀስቶችን ይጠቀሙ።'
                        : 'Drag to turn the pack, or use the left and right arrows.'
                    : supported
                      ? am
                          ? 'በመጫን ላይ…'
                          : 'Opening the pack…'
                      : am
                        ? 'የጥቅሉ ፎቶ ይታያል።'
                        : 'Showing the pack photo.'}
            </p>
            {available && (
                <div className="bc-pack-controls">
                    <button
                        type="button"
                        onClick={() => setAngle((value) => value - turn)}
                        aria-label={am ? 'ወደ ግራ አዙር' : 'Turn left'}
                    >
                        <ChevronLeft aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setAngle(initialAngle)}
                    >
                        <RotateCcw aria-hidden="true" />
                        {am ? 'የፊት እይታ' : 'Front view'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setAngle((value) => value + turn)}
                        aria-label={am ? 'ወደ ቀኝ አዙር' : 'Turn right'}
                    >
                        <ChevronRight aria-hidden="true" />
                    </button>
                </div>
            )}
        </div>
    );
}
