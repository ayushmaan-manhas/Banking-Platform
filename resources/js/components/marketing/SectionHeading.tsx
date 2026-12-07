import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { revealProps } from './motion';

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div className={cn('inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.22em] text-aqua-400 uppercase', className)}>
            <span className="h-px w-6 bg-linear-to-r from-transparent to-aqua-400" />
            {children}
        </div>
    );
}

/** Pill with a light beam running around its border. */
export function BeamPill({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <span className={cn('bt-beam relative inline-flex rounded-full p-px', className)}>
            <span className="inline-flex items-center gap-2 rounded-full bg-ink-950/90 px-4 py-1.5 text-xs font-medium text-ink-200 backdrop-blur">{children}</span>
        </span>
    );
}

export function SectionHeading({
    eyebrow,
    title,
    description,
    align = 'center',
    className,
}: {
    eyebrow?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    align?: 'center' | 'left';
    className?: string;
}) {
    return (
        <motion.div {...revealProps()} className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight text-balance text-white sm:text-5xl">{title}</h2>
            {description && <p className="mt-5 text-lg leading-relaxed text-pretty text-ink-300">{description}</p>}
        </motion.div>
    );
}
