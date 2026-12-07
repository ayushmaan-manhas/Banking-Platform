import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const edgeFade = 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)';

/**
 * Endless horizontal ticker. The items are rendered twice and the track slides by exactly
 * half its width, so the loop is seamless. Hover pauses it; the copy is hidden from readers.
 */
export function Marquee({ items, reverse = false, className }: { items: ReactNode[]; reverse?: boolean; className?: string }) {
    return (
        <div className={cn('group flex overflow-hidden', className)} style={{ maskImage: edgeFade, WebkitMaskImage: edgeFade }}>
            <div className={cn('flex w-max shrink-0 animate-marquee items-center gap-10 pr-10 group-hover:[animation-play-state:paused]', reverse && '[animation-direction:reverse]')}>
                {[...items, ...items].map((item, i) => (
                    <div key={i} aria-hidden={i >= items.length || undefined} className="flex shrink-0 items-center gap-10">
                        {item}
                        <span className="text-brand-400/70">✦</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
