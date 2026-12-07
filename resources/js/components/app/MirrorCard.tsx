import { useRef, type ComponentProps, type PointerEvent } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { BankCardFace } from '@/components/marketing/BankCard';
import { cn } from '@/lib/utils';

const mirrorFade = 'linear-gradient(to bottom, rgb(0 0 0 / 0.35), transparent 55%)';

/**
 * A customer's card that tilts towards the pointer with a moving glare and stands on a
 * glossy floor with a mirror reflection (a flipped, masked copy: works in every browser,
 * unlike -webkit-box-reflect).
 */
export function MirrorCard({ className, reflection = true, ...face }: ComponentProps<typeof BankCardFace> & { reflection?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const px = useMotionValue(0.5);
    const py = useMotionValue(0.5);
    const sx = useSpring(px, { stiffness: 150, damping: 18, mass: 0.5 });
    const sy = useSpring(py, { stiffness: 150, damping: 18, mass: 0.5 });
    const rotateY = useTransform(sx, [0, 1], [-14, 14]);
    const rotateX = useTransform(sy, [0, 1], [10, -10]);
    const mirrorRotateX = useTransform(rotateX, (v) => -v);
    const glareX = useTransform(sx, [0, 1], [0, 100]);
    const glareY = useTransform(sy, [0, 1], [0, 100]);
    const glare = useMotionTemplate`radial-gradient(300px circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.28), transparent 50%)`;

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        if (reduce || e.pointerType !== 'mouse') return;
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        px.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
        py.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    };

    const reset = () => {
        px.set(0.5);
        py.set(0.5);
    };

    return (
        <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} className={cn('relative select-none [perspective:1100px]', className)}>
            <motion.div style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }} className="relative">
                <BankCardFace {...face} />
                <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[22px] mix-blend-soft-light" style={{ background: glare }} />
            </motion.div>

            {reflection && (
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full">
                    <div className="mx-auto mt-1.5 h-px w-3/4 bg-linear-to-r from-transparent via-white/25 to-transparent" />
                    <div className="mt-2" style={{ maskImage: mirrorFade, WebkitMaskImage: mirrorFade }}>
                        <motion.div style={{ rotateX: mirrorRotateX, rotateY }}>
                            <div className="opacity-60 blur-[1px]" style={{ transform: 'scaleY(-1)' }}>
                                <BankCardFace {...face} />
                            </div>
                        </motion.div>
                    </div>
                </div>
            )}
        </div>
    );
}
