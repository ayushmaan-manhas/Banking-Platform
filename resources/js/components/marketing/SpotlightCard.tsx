import { useRef, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Glass panel with a soft light that follows the cursor. The position is written to CSS
 * variables on the element, so moving the mouse never re-renders React.
 */
export function SpotlightCard({ className, contentClassName, children }: { className?: string; contentClassName?: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--x', `${e.clientX - rect.left}px`);
        el.style.setProperty('--y', `${e.clientY - rect.top}px`);
    };

    return (
        <div ref={ref} onPointerMove={onMove} className={cn('group glass relative overflow-hidden rounded-3xl', className)}>
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{ background: 'radial-gradient(520px circle at var(--x, 50%) var(--y, 50%), rgb(139 92 246 / 0.16), transparent 42%)' }}
            />
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                    padding: 1,
                    background: 'radial-gradient(360px circle at var(--x, 50%) var(--y, 50%), rgb(34 211 238 / 0.45), transparent 45%)',
                    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    WebkitMaskComposite: 'xor',
                    mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
                }}
            />
            <div className={cn('relative h-full', contentClassName)}>{children}</div>
        </div>
    );
}
