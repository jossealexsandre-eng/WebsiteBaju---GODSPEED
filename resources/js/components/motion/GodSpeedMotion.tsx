import {
    AnimatePresence,
    HTMLMotionProps,
    Transition,
    Variants,
    motion,
    useMotionValue,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
} from 'framer-motion';
import { ReactNode, useEffect, useRef, useState } from 'react';

/**
 * GodSpeed. Motion Physics & Signature Easing Curves
 * Velocity meets serene editorial stillness.
 */
export const GS_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const GS_EASE_SHUTTER: [number, number, number, number] = [0.77, 0, 0.175, 1];

export const GS_SPRING_TACTILE: Transition = {
    type: 'spring',
    stiffness: 460,
    damping: 32,
    mass: 0.7,
};

export const GS_SPRING_GLIDE: Transition = {
    type: 'spring',
    stiffness: 380,
    damping: 34,
    mass: 0.8,
};

export const GS_SPRING_DRAWER: Transition = {
    type: 'spring',
    stiffness: 340,
    damping: 36,
    mass: 0.85,
};

export const GS_VIEWPORT = {
    once: true,
    amount: 'some' as const,
};

export const staggerGridVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.065,
            delayChildren: 0.04,
        },
    },
};

export const staggerItemVariants: Variants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.55,
            ease: GS_EASE,
        },
    },
};

/**
 * Razor-thin spring-damped top scroll progress ribbon across the entire storefront.
 */
export function MotionScrollProgress() {
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, {
        stiffness: 220,
        damping: 32,
        restDelta: 0.001,
    });

    return (
        <motion.div
            aria-hidden="true"
            style={{ scaleX }}
            className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-[#191919]"
        />
    );
}

interface ClickPulse {
    id: number;
    x: number;
    y: number;
}

/**
 * Ultra-subtle architectural hairline reticle ring that emanates briefly at every click/tap point.
 */
export function PointerClickRing() {
    const prefersReduced = useReducedMotion();
    const [pulses, setPulses] = useState<ClickPulse[]>([]);

    useEffect(() => {
        if (prefersReduced) {
            return;
        }

        const handlePointerDown = (e: PointerEvent) => {
            if (e.button !== 0 && e.pointerType === 'mouse') {
                return;
            }
            const id = Date.now() + Math.random();
            setPulses((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
            window.setTimeout(() => {
                setPulses((prev) => prev.filter((p) => p.id !== id));
            }, 520);
        };

        window.addEventListener('pointerdown', handlePointerDown, { passive: true });
        return () => window.removeEventListener('pointerdown', handlePointerDown);
    }, [prefersReduced]);

    if (prefersReduced) {
        return null;
    }

    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
            <AnimatePresence>
                {pulses.map((pulse) => (
                    <motion.span
                        key={pulse.id}
                        initial={{ opacity: 0.55, scale: 0.15 }}
                        animate={{ opacity: 0, scale: 1.9 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.46, ease: GS_EASE }}
                        style={{
                            left: pulse.x - 14,
                            top: pulse.y - 14,
                        }}
                        className="fixed h-7 w-7 rounded-full border border-[#191919]/45 mix-blend-difference"
                    />
                ))}
            </AnimatePresence>
        </div>
    );
}

/**
 * Masked editorial typography rise: text rises cleanly out of an invisible baseline mask.
 */
export function EditorialTextMask({
    children,
    className = '',
    delay = 0,
}: {
    children: ReactNode;
    className?: string;
    delay?: number;
}) {
    const prefersReduced = useReducedMotion();

    return (
        <span className={`block overflow-hidden ${className}`}>
            <motion.span
                className="block"
                initial={prefersReduced ? false : { y: '105%', opacity: 0 }}
                whileInView={{ y: '0%', opacity: 1 }}
                viewport={GS_VIEWPORT}
                transition={{ duration: 0.62, delay, ease: GS_EASE }}
            >
                {children}
            </motion.span>
        </span>
    );
}

/**
 * Camera-shutter / darkroom curtain reveal for editorial images & media frames.
 */
export function EditorialCurtainReveal({
    children,
    className = '',
    delay = 0,
}: {
    children: ReactNode;
    className?: string;
    delay?: number;
}) {
    const prefersReduced = useReducedMotion();

    return (
        <motion.div
            className={className}
            initial={
                prefersReduced
                    ? false
                    : {
                          clipPath: 'inset(10% 0% 10% 0%)',
                          opacity: 0,
                          scale: 1.04,
                      }
            }
            whileInView={{
                clipPath: 'inset(0% 0% 0% 0%)',
                opacity: 1,
                scale: 1,
            }}
            viewport={GS_VIEWPORT}
            transition={{ duration: 0.85, delay, ease: GS_EASE_SHUTTER }}
        >
            {children}
        </motion.div>
    );
}

/**
 * Scroll-linked vertical parallax image frame using useScroll + useTransform + useSpring.
 */
export function ParallaxFrame({
    children,
    className = '',
    strength = 28,
}: {
    children: ReactNode;
    className?: string;
    strength?: number;
}) {
    const prefersReduced = useReducedMotion();
    const containerRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ['start end', 'end start'],
    });

    const smoothProgress = useSpring(scrollYProgress, {
        stiffness: 160,
        damping: 28,
        mass: 0.25,
    });
    const y = useTransform(smoothProgress, [0, 1], [-strength, strength]);

    return (
        <div ref={containerRef} className={`overflow-hidden ${className}`}>
            <motion.div
                style={prefersReduced ? undefined : { y, scale: 1.09 }}
                className="h-full w-full will-change-transform"
            >
                {children}
            </motion.div>
        </div>
    );
}

/**
 * Editorial hairline divider that draws itself smoothly left-to-right when entering viewport.
 */
export function HairlineDraw({ className = '', delay = 0 }: { className?: string; delay?: number }) {
    const prefersReduced = useReducedMotion();

    return (
        <motion.div
            aria-hidden="true"
            initial={prefersReduced ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={GS_VIEWPORT}
            transition={{ duration: 0.72, delay, ease: GS_EASE }}
            className={`origin-left ${className}`}
        />
    );
}

/**
 * Subtle magnetic cursor wrapper (no React re-renders: pure MotionValue + useSpring)
 * combined with tactile press scale on tap.
 */
export function MagneticWrap({
    children,
    className = 'inline-block',
    pull = 7,
}: {
    children: ReactNode;
    className?: string;
    pull?: number;
}) {
    const prefersReduced = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const x = useSpring(rawX, { stiffness: 260, damping: 18, mass: 0.35 });
    const y = useSpring(rawY, { stiffness: 260, damping: 18, mass: 0.35 });

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (prefersReduced || !ref.current) {
            return;
        }
        const rect = ref.current.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        rawX.set(relX * pull);
        rawY.set(relY * pull);
    };

    const handleMouseLeave = () => {
        rawX.set(0);
        rawY.set(0);
    };

    return (
        <motion.div
            ref={ref}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={prefersReduced ? undefined : { x, y }}
            whileTap={prefersReduced ? undefined : { scale: 0.965 }}
            transition={GS_SPRING_TACTILE}
            className={className}
        >
            {children}
        </motion.div>
    );
}

/**
 * Reusable scroll-triggered gentle editorial fade-up block.
 */
export function MotionReveal({
    children,
    className = '',
    delay = 0,
    yOffset = 20,
    ...rest
}: HTMLMotionProps<'div'> & {
    delay?: number;
    yOffset?: number;
}) {
    const prefersReduced = useReducedMotion();

    return (
        <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: yOffset }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={GS_VIEWPORT}
            transition={{ duration: 0.58, delay, ease: GS_EASE }}
            className={className}
            {...rest}
        >
            {children}
        </motion.div>
    );
}

/**
 * Choreographed Stagger Grid & Item wrappers using Framer Motion variants.
 */
export function MotionStaggerGrid({
    children,
    className = '',
    ...rest
}: HTMLMotionProps<'div'>) {
    const prefersReduced = useReducedMotion();

    return (
        <motion.div
            variants={staggerGridVariants}
            initial={prefersReduced ? false : 'hidden'}
            whileInView="visible"
            viewport={GS_VIEWPORT}
            className={className}
            {...rest}
        >
            {children}
        </motion.div>
    );
}

export function MotionStaggerItem({
    children,
    className = '',
    ...rest
}: HTMLMotionProps<'div'>) {
    return (
        <motion.div variants={staggerItemVariants} className={className} {...rest}>
            {children}
        </motion.div>
    );
}

/**
 * Vertical ticker digit flip for live counters, quantities, and countdown clocks.
 */
export function AnimatedDigit({
    value,
    className = '',
}: {
    value: string | number;
    className?: string;
}) {
    return (
        <span className={`relative inline-flex overflow-hidden align-bottom ${className}`}>
            <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                    key={String(value)}
                    initial={{ y: '65%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    exit={{ y: '-65%', opacity: 0 }}
                    transition={{ duration: 0.22, ease: GS_EASE }}
                    className="inline-block tabular-nums"
                >
                    {value}
                </motion.span>
            </AnimatePresence>
        </span>
    );
}
