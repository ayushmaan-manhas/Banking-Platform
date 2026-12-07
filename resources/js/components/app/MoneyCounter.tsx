import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { money } from '@/lib/utils';

/**
 * Animated euro amount (integer cents). Counts from the previous value to the new one and
 * writes straight to the DOM node, so the animation never re-renders React.
 */
export function MoneyCounter({ minor, className, duration = 1.2 }: { minor: number; className?: string; duration?: number }) {
    const ref = useRef<HTMLSpanElement>(null);
    const previous = useRef(0);
    const reduce = useReducedMotion();

    useEffect(() => {
        const node = ref.current;
        if (!node) return;
        const from = previous.current;
        previous.current = minor;

        if (reduce || from === minor) {
            node.textContent = money(minor);
            return;
        }

        const controls = animate(from, minor, {
            duration,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (v) => {
                node.textContent = money(Math.round(v));
            },
        });
        return () => controls.stop();
    }, [minor, duration, reduce]);

    return (
        <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {money(0)}
        </span>
    );
}
