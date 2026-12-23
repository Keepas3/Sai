'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Season } from './season/season';
import { useSeason } from './season/useSeason';

// Second, much rarer easter egg — independent of the canvas petal system
// below. It can't be drawn as another falling petal: the canvas is
// `pointer-events-none` and sits behind all page content, so a canvas
// sprite can't be reliably clicked without fragile hit-testing (and risks
// swallowing clicks meant for the rest of the site if pointer-events were
// enabled on the whole canvas). Instead this renders a real DOM <Link>/
// <img> that fades in at a random spot every so often — only present in
// the DOM while visible, so it never intercepts clicks otherwise.
const SANDWICH_CAT_CHECK_INTERVAL_MS = 7_000;
const SANDWICH_CAT_PROBABILITY = 0.025;
const SANDWICH_CAT_VISIBLE_MS = 7_000;
const SANDWICH_CAT_SIZE_PX = 19; // ~70% smaller than the original 64px

// Picks a spot hugging one of the four screen edges (vw/vh %) — never
// anywhere near the center — so the sandwich cat stays a peripheral find
// rather than something planted in the middle of whatever you're reading.
const EDGE_MARGIN = 8; // vw/vh % — how close to the true edge it can land
const EDGE_BAND = 14; // vw/vh % — how deep the "hugging the edge" band is
function getRandomEdgePosition() {
    const side = Math.floor(Math.random() * 4); // 0: left, 1: right, 2: top, 3: bottom
    const along = EDGE_MARGIN + Math.random() * (100 - EDGE_MARGIN * 2);
    const near = EDGE_MARGIN + Math.random() * (EDGE_BAND - EDGE_MARGIN);

    switch (side) {
        case 0: return { x: near, y: along };
        case 1: return { x: 100 - near, y: along };
        case 2: return { x: along, y: near };
        default: return { x: along, y: 100 - near };
    }
}

// What falls in each season. Speeds are pixels per frame, before depth scaling.
const FALLING: Record<Season, {
    count: number;
    width: number;
    height: number;
    speedY: [number, number];
    speedX: [number, number];
    sway: number;
    flips: boolean;       // petals tumble end over end; snow doesn't
    // The easter egg among them: Reimu in spring, a snowman in winter.
    rare: {
        chance: number;    // per item
        width: number;
        height: number;
        minDepth: number;  // 0.4 is farthest away (small and faint), 1 nearest
        // Radians per frame for both its turning and its flipping over. Left
        // out, it tumbles at the same easy pace as a petal.
        tumble?: [number, number];
    };
}> = {
    spring: {
        count: 30, width: 20, height: 24, speedY: [1.5, 3.5], speedX: [-0.2, 2.3], sway: 0.5, flips: true,
        rare: { chance: 0.03, width: 20, height: 24, minDepth: 0.4 },
    },
    winter: {
        count: 90, width: 10, height: 10, speedY: [1, 2.3], speedX: [-0.4, 0.6], sway: 0.6, flips: false,
        // Rarer per item than Reimu, since there are far more flakes than petals.
        // Kept near the front so it can be made out among them.
        rare: { chance: 0.01, width: 24, height: 29, minDepth: 0.8, tumble: [0.025, 0.05] },
    },
};

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);

// Snow is drawn here rather than loaded: a soft dot, and a six-armed crystal.
function makeSnowSprites(): HTMLCanvasElement[] {
    const size = 32;
    const sprite = (paint: (ctx: CanvasRenderingContext2D) => void) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.translate(size / 2, size / 2);
            paint(ctx);
        }
        return canvas;
    };
    const dot = sprite((ctx) => {
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size / 2);
        glow.addColorStop(0, 'rgba(255,255,255,1)');
        glow.addColorStop(0.45, 'rgba(235,244,255,0.85)');
        glow.addColorStop(1, 'rgba(235,244,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-size / 2, -size / 2, size, size);
    });
    const crystal = sprite((ctx) => {
        ctx.strokeStyle = 'rgba(240,248,255,0.95)';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        for (let arm = 0; arm < 6; arm++) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -14);
            ctx.moveTo(0, -8);
            ctx.lineTo(-4, -12);
            ctx.moveTo(0, -8);
            ctx.lineTo(4, -12);
            ctx.stroke();
            ctx.rotate(Math.PI / 3);
        }
    });
    // Mostly dots, so the crystals stand out.
    return [dot, dot, dot, crystal];
}

// A two-ball yukidaruma with a bucket for a hat, drawn on an 80x96 canvas.
function makeSnowman(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3a4a66';
    const shape = (fill: string, path: () => void) => {
        ctx.beginPath();
        path();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.stroke();
    };
    const dot = (x: number, y: number, r: number) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#1c1c22';
        ctx.fill();
    };

    shape('#f7fbff', () => ctx.arc(40, 68, 26, 0, Math.PI * 2)); // body
    shape('#f7fbff', () => ctx.arc(40, 35, 19, 0, Math.PI * 2)); // head
    shape('#e5729f', () => ctx.roundRect(22, 47, 36, 9, 4));     // scarf
    shape('#e5729f', () => ctx.roundRect(47, 53, 9, 17, 3));     // scarf tail
    shape('#c2402f', () => {                                     // bucket
        ctx.moveTo(29, 3);
        ctx.lineTo(51, 3);
        ctx.lineTo(56, 21);
        ctx.lineTo(24, 21);
        ctx.closePath();
    });
    dot(33, 31, 3);
    dot(47, 31, 3);
    shape('#f29b38', () => {                                     // carrot nose
        ctx.moveTo(39, 35);
        ctx.lineTo(54, 39);
        ctx.lineTo(39, 42);
        ctx.closePath();
    });
    dot(38, 66, 2.8);
    dot(38, 78, 2.8);
    return canvas;
}

export default function SakuraCanvas() {
    const season = useSeason();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [sandwichCatPos, setSandwichCatPos] = useState<{ x: number; y: number } | null>(null);
    const [sandwichCatFadeIn, setSandwichCatFadeIn] = useState(false);

    useEffect(() => {
        const rollForSandwichCat = setInterval(() => {
            setSandwichCatPos((current) => {
                if (current) return current; // already showing — don't restart it
                if (Math.random() >= SANDWICH_CAT_PROBABILITY) return current;
                return getRandomEdgePosition();
            });
        }, SANDWICH_CAT_CHECK_INTERVAL_MS);

        return () => clearInterval(rollForSandwichCat);
    }, []);

    useEffect(() => {
        if (!sandwichCatPos) return;

        setSandwichCatFadeIn(false);
        const fadeInId = setTimeout(() => setSandwichCatFadeIn(true), 20);
        const hideId = setTimeout(() => {
            setSandwichCatFadeIn(false);
            setTimeout(() => setSandwichCatPos(null), 500); // let the fade-out finish first
        }, SANDWICH_CAT_VISIBLE_MS);

        return () => {
            clearTimeout(fadeInId);
            clearTimeout(hideId);
        };
    }, [sandwichCatPos]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !season) return;
        const falling = FALLING[season];
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // --- 1. SPRITES & RATIO LAYOUT CONFIGS ---
        const regularPaths = season === 'spring' ? ['/sakura.png', '/sakura2.png'] : [];
        const rarePath = '/reimu.png'; // spring's rare one; winter's is drawn

        const regularImages: (HTMLImageElement | HTMLCanvasElement)[] = season === 'winter' ? makeSnowSprites() : [];
        let rareImage: HTMLImageElement | HTMLCanvasElement | null = null;
        let loadedImageCount = 0;
        const totalImagesToLoad = regularPaths.length + (season === 'spring' ? 1 : 0);

        // Preload standard uniform items
        regularPaths.forEach((path) => {
            const img = new Image();
            img.src = path;
            img.onload = () => loadedImageCount++;
            img.onerror = () => console.error(`Failed loading layout path: ${path}`);
            regularImages.push(img);
        });

        // Preload rare asset node item
        if (season === 'winter') {
            rareImage = makeSnowman();
        } else {
            const img = new Image();
            img.src = rarePath;
            img.onload = () => loadedImageCount++;
            img.onerror = () => console.error(`Failed loading rare layout path: ${rarePath}`);
            rareImage = img;
        }

        let animationFrameId: number;
        const petalsArray: Petal[] = [];

        // --- VIEWPORT & RESOLUTION TRACKING ---
        let logicalWidth = window.innerWidth;
        let logicalHeight = window.innerHeight;

        const resizeCanvas = () => {
            logicalWidth = window.innerWidth;
            logicalHeight = window.innerHeight;
            const dpr = window.devicePixelRatio || 1;
            
            canvas.width = logicalWidth * dpr;
            canvas.height = logicalHeight * dpr;
            canvas.style.width = `${logicalWidth}px`;
            canvas.style.height = `${logicalHeight}px`;
            
            ctx.scale(dpr, dpr);
        };
        
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        class Petal {
            x!: number; y!: number; w!: number; h!: number;
            opacity!: number; speedY!: number; speedX!: number;
            angle!: number; spinSpeed!: number; flipSpeed!: number; flip!: number;
            image!: HTMLImageElement | HTMLCanvasElement;
            rare!: boolean;

            constructor() {
                this.init(true);
            }

            init(isFirstLoad = false) {
                
                this.rare = Math.random() < falling.rare.chance;
                if (this.rare && rareImage) {
                    this.image = rareImage;
                } else {
                    this.image = regularImages[Math.floor(Math.random() * regularImages.length)];
                }
                
                this.x = Math.random() * logicalWidth;
                this.y = isFirstLoad ? Math.random() * logicalHeight : -50; 
                
                const minDepth = this.rare ? falling.rare.minDepth : 0.4;
                const depth = Math.random() * (1 - minDepth) + minDepth;
                const shape = this.rare ? falling.rare : falling;
                this.w = shape.width * depth; 
                this.h = shape.height * depth; 
                
                this.opacity = depth; 
                this.speedY = between(falling.speedY) * depth;
                this.speedX = between(falling.speedX);
                
                this.angle = Math.random() * Math.PI * 2;
                this.spinSpeed = Math.random() * 0.025 - 0.005;
                this.flipSpeed = Math.random() * 0.025 + 0.005;
                const tumble = this.rare ? falling.rare.tumble : undefined;
                if (tumble) {
                    this.spinSpeed = between(tumble) * (Math.random() < 0.5 ? -1 : 1);
                    this.flipSpeed = between(tumble);
                }
                this.flip = Math.random() * Math.PI;
            }

            draw() {
                if (!ctx || (this.image instanceof HTMLImageElement && !this.image.complete)) return;
                ctx.save();
                ctx.translate(this.x, this.y);
                ctx.rotate(this.angle);
                if (falling.flips || this.rare) ctx.scale(Math.sin(this.flip), 1);
                ctx.globalAlpha = this.opacity;
                ctx.drawImage(this.image, -this.w / 2, -this.h / 2, this.w, this.h);
                ctx.restore();
            }

            update() {
                this.y += this.speedY;
                this.x += this.speedX + Math.sin(this.y * 0.01 + this.angle) * falling.sway;
                this.angle += this.spinSpeed;
                this.flip += this.flipSpeed;

                if (this.y > logicalHeight + this.h || this.x > logicalWidth + this.w || this.x < -this.w) {
                    this.init();
                }
            }
        }

        // Loop checks if loading thresholds have completed smoothly before execution bounds trigger
        const checkAllLoaded = setInterval(() => {
            if (loadedImageCount === totalImagesToLoad) {
                clearInterval(checkAllLoaded);
                
                for (let i = 0; i < falling.count; i++) {
                    petalsArray.push(new Petal());
                }

                const animate = () => {
                    ctx.clearRect(0, 0, logicalWidth, logicalHeight);
                    for (let i = 0; i < petalsArray.length; i++) {
                        petalsArray[i].update();
                        petalsArray[i].draw();
                    }
                    animationFrameId = requestAnimationFrame(animate);
                };
                animate();
            }
        }, 50);

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            cancelAnimationFrame(animationFrameId);
            clearInterval(checkAllLoaded);
        };
    }, [season]);

    return (
        <>
            <canvas
                ref={canvasRef}
                className="fixed top-0 left-0 z-[-1] pointer-events-none block"
            />
            {sandwichCatPos && (
                <Link
                    href="/sandwich-cat"
                    className="fixed z-1050 transition-opacity duration-500"
                    style={{
                        left: `${sandwichCatPos.x}%`,
                        top: `${sandwichCatPos.y}%`,
                        opacity: sandwichCatFadeIn ? 1 : 0,
                    }}
                    aria-label="A very rare sandwich cat"
                >
                    <img
                        src="/sandwich_cat.png"
                        alt="Sandwich cat"
                        style={{ width: `${SANDWICH_CAT_SIZE_PX}px`, height: 'auto', display: 'block' }}
                    />
                </Link>
            )}
        </>
    );
}