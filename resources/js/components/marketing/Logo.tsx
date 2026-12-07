import { cn } from '@/lib/utils';

/** BankTech mark (same gradient "B" as the favicon) with an optional wordmark. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
    return (
        <span className={cn('inline-flex items-center gap-2.5', className)}>
            <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-brand-gradient shadow-glow">
                <span className="font-display text-lg leading-none font-bold text-white">B</span>
                <span className="absolute inset-0 rounded-xl ring-1 ring-white/25 ring-inset" />
            </span>
            {!compact && (
                <span className="font-display text-lg font-semibold tracking-tight text-white">
                    Bank<span className="text-gradient">Tech</span>
                </span>
            )}
        </span>
    );
}
