import { useEffect, useRef } from 'react';
import { animate, useInView } from 'motion/react';
import { prefersReducedMotion } from './gsap';

/**
 * Counts from `from` to `to` the first time it scrolls into view. Writes straight to the DOM
 * node, so a running count never re-renders React.
 */
export function Counter({ to, from = 0, duration = 1.8, suffix, className }: { to: number; from?: number; duration?: number; suffix?: string; className?: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true, margin: '0px 0px -15% 0px' });

    useEffect(() => {
        const node = ref.current;
        if (!inView || !node) return;
        if (prefersReducedMotion()) {
            node.textContent = String(to);
            return;
        }
        const controls = animate(from, to, {
            duration,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (value) => {
                node.textContent = String(Math.round(value));
            },
        });
        return () => controls.stop();
    }, [inView, from, to, duration]);

    return (
        <span className={className}>
            <span ref={ref} className="tabular-nums">
                {from}
            </span>
            {suffix}
        </span>
    );
}
