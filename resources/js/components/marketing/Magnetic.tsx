import { useRef, type MouseEvent, type ReactNode } from 'react';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { cn } from '@/lib/utils';

/** Pulls its child towards the cursor while hovered, then springs back. Mouse only. */
export function Magnetic({ children, strength = 0.3, className }: { children: ReactNode; strength?: number; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
    const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });

    const onMove = (e: MouseEvent<HTMLDivElement>) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect || reduce) return;
        x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
        y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
    };

    const reset = () => {
        x.set(0);
        y.set(0);
    };

    return (
        <motion.div ref={ref} onMouseMove={onMove} onMouseLeave={reset} style={{ x, y }} className={cn('inline-block', className)}>
            {children}
        </motion.div>
    );
}
