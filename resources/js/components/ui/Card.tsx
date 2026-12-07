import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div className={cn('glass rounded-2xl', className)} {...props}>
            {children}
        </div>
    );
}

export function CardHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
    return (
        <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6', className)}>
            <div className="min-w-0">
                <h3 className="font-display text-base font-semibold text-white">{title}</h3>
                {description && <p className="mt-0.5 text-sm text-ink-300">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
    );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
    return <div className={cn('px-5 py-5 sm:px-6', className)}>{children}</div>;
}

export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                {eyebrow && <div className="mb-1 text-xs font-semibold tracking-[0.18em] text-aqua-400 uppercase">{eyebrow}</div>}
                <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
                {description && <p className="mt-1 max-w-2xl text-sm text-ink-300">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Stat({ label, value, hint, icon, tone = 'default' }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: 'default' | 'success' | 'danger' | 'warning' | 'brand' }) {
    const tones = {
        default: 'from-white/10 to-white/0 text-ink-100',
        brand: 'from-brand-500/30 to-aqua-400/10 text-brand-200',
        success: 'from-success-500/25 to-transparent text-success-400',
        danger: 'from-danger-500/25 to-transparent text-danger-400',
        warning: 'from-warning-400/25 to-transparent text-warning-400',
    } as const;
    return (
        <Card className="relative overflow-hidden p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-[13px] text-ink-300">{label}</div>
                    <div className="mt-2 font-display text-2xl font-semibold tracking-tight text-white tabular-nums">{value}</div>
                    {hint && <div className="mt-1 text-xs text-ink-400">{hint}</div>}
                </div>
                {icon && <div className={cn('grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br', tones[tone])}>{icon}</div>}
            </div>
        </Card>
    );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode }) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            {icon && <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-white/5 text-ink-300">{icon}</div>}
            <div className="font-display text-base font-semibold text-white">{title}</div>
            {description && <p className="mt-1 max-w-sm text-sm text-ink-300">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn('skeleton rounded-lg', className)} />;
}
