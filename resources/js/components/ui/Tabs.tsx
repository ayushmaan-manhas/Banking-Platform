import { motion } from 'motion/react';
import { useId } from 'react';
import { cn } from '@/lib/utils';

/** Segmented control with a sliding highlight. */
export function Tabs<T extends string>({ value, onChange, items, className }: {
    value: T;
    onChange: (v: T) => void;
    items: { value: T; label: string; count?: number }[];
    className?: string;
}) {
    const id = useId();
    return (
        <div className={cn('inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1', className)}>
            {items.map((item) => {
                const active = item.value === value;
                return (
                    <button
                        key={item.value}
                        onClick={() => onChange(item.value)}
                        className={cn('relative rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors', active ? 'text-white' : 'text-ink-300 hover:text-white')}
                    >
                        {active && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-lg bg-white/10" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
                        <span className="relative flex items-center gap-2">
                            {item.label}
                            {item.count !== undefined && item.count > 0 && (
                                <span className="rounded-full bg-brand-500/30 px-1.5 text-[11px] text-brand-100">{item.count}</span>
                            )}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
