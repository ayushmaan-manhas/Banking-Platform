import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const tones: Record<Tone, string> = {
    neutral: 'bg-white/5 text-ink-200 ring-white/10',
    brand: 'bg-brand-500/15 text-brand-200 ring-brand-400/25',
    success: 'bg-success-500/12 text-success-400 ring-success-400/25',
    warning: 'bg-warning-400/12 text-warning-400 ring-warning-400/25',
    danger: 'bg-danger-500/12 text-danger-400 ring-danger-400/25',
    info: 'bg-aqua-400/12 text-aqua-300 ring-aqua-400/25',
};

export function Badge({ tone = 'neutral', children, className, dot = false }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
    return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap', tones[tone], className)}>
            {dot && <span className="size-1.5 rounded-full bg-current" />}
            {children}
        </span>
    );
}

/** One place that maps every status in the API to a colour and a readable label. */
const statusTones: Record<string, Tone> = {
    pending: 'warning',
    pending_review: 'warning',
    requested: 'warning',
    active: 'success',
    approved: 'success',
    completed: 'success',
    rejected: 'danger',
    declined: 'danger',
    failed: 'danger',
    blocked: 'danger',
    cancelled: 'neutral',
    closed: 'neutral',
    disabled: 'neutral',
    frozen: 'info',
    shipped: 'info',
    answered: 'info',
    open: 'warning',
    reversed: 'brand',
    suspended: 'danger',
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
    const key = (status ?? 'unknown').toLowerCase();
    const label = key.replace(/_/g, ' ');
    return (
        <Badge tone={statusTones[key] ?? 'neutral'} dot>
            {label.charAt(0).toUpperCase() + label.slice(1)}
        </Badge>
    );
}
