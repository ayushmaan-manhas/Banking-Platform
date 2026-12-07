import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { cn, initials } from '@/lib/utils';

/**
 * After any admin decision: refetch every active admin query (the list on screen, the
 * dashboard and the sidebar queue badges, which all live under the ['admin'] key).
 */
export function useAdminRefresh() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey: ['admin'] });
}

/** Search box that reports its value 300 ms after the admin stops typing. */
export function SearchInput({ value, onChange, placeholder = 'Search…', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
    const [text, setText] = useState(value);

    useEffect(() => setText(value), [value]);

    useEffect(() => {
        if (text === value) return;
        const id = window.setTimeout(() => onChange(text.trim()), 300);
        return () => window.clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);

    return (
        <label className={cn('relative block w-full sm:w-72', className)}>
            <span className="sr-only">{placeholder}</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
            <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pr-9 pl-10 text-sm text-white outline-none placeholder:text-ink-400 focus:border-brand-400/70 focus:ring-4 focus:ring-brand-500/15"
            />
            {text && (
                <button type="button" onClick={() => setText('')} className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-ink-400 hover:text-white" aria-label="Clear search">
                    <X className="size-3.5" />
                </button>
            )}
        </label>
    );
}

/** Small filter select for toolbars (no label row, compact height). */
export function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
    return (
        <label className="relative">
            <span className="sr-only">{label}</span>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="h-10 appearance-none rounded-xl border border-white/10 bg-white/[0.04] pr-9 pl-3.5 text-sm text-white outline-none focus:border-brand-400/70 [&>option]:bg-ink-900"
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
            <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-400">
                <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
            </svg>
        </label>
    );
}

export function Toolbar({ children }: { children: ReactNode }) {
    return <div className="flex flex-wrap items-center gap-2 border-b border-white/5 px-5 py-3 sm:px-6">{children}</div>;
}

/** Label / value grid for detail drawers. */
export function DetailList({ items, className }: { items: [ReactNode, ReactNode][]; className?: string }) {
    return (
        <dl className={cn('grid gap-x-6 gap-y-3 sm:grid-cols-2', className)}>
            {items.map(([label, value], i) => (
                <div key={i} className="min-w-0">
                    <dt className="text-xs text-ink-400">{label}</dt>
                    <dd className="mt-0.5 text-sm break-words text-white">{value ?? '—'}</dd>
                </div>
            ))}
        </dl>
    );
}

export function Section({ title, children, actions }: { title: ReactNode; children: ReactNode; actions?: ReactNode }) {
    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">{title}</h3>
                {actions}
            </div>
            {children}
        </section>
    );
}

export function Avatar({ name, className }: { name: string | null | undefined; className?: string }) {
    return <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-xs font-semibold text-ink-100 ring-1 ring-white/10', className)}>{initials(name)}</span>;
}

/** Name + email cell used in most admin tables. */
export function PersonCell({ name, email }: { name: string | null | undefined; email?: string | null }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <Avatar name={name} />
            <div className="min-w-0">
                <div className="truncate font-medium text-white">{name ?? '—'}</div>
                {email && <div className="truncate text-xs text-ink-400">{email}</div>}
            </div>
        </div>
    );
}

/** Same gradients as the card artwork (BankCardFace), for swatches and table thumbnails. */
export const CARD_SWATCH: Record<string, string> = {
    aurora: 'linear-gradient(135deg,#120d2e,#3a1c8c 48%,#0b6f86)',
    midnight: 'linear-gradient(135deg,#0b0d16,#1c2135 55%,#2a3150)',
    glacier: 'linear-gradient(135deg,#04222b,#0b6f86 50%,#5b2fd0)',
    sunset: 'linear-gradient(135deg,#2a0a1e,#9d2b54 50%,#f08a4b)',
};

export function MiniCard({ design, last4, muted }: { design: string; last4: string | null; muted?: boolean }) {
    return (
        <span
            aria-hidden
            style={{ background: CARD_SWATCH[design] ?? CARD_SWATCH.aurora }}
            className={cn('relative flex h-9 w-14 shrink-0 items-end justify-end overflow-hidden rounded-md border border-white/15 px-1.5 pb-1 font-mono text-[9px] text-white/90 shadow-lg', muted && 'opacity-50 grayscale')}
        >
            <span className="absolute top-1.5 left-1.5 h-1.5 w-2.5 rounded-[2px] bg-[#e6c877]/90" />
            {last4 ?? '····'}
        </span>
    );
}

export const PAYMENT_TYPES = [
    { value: '', label: 'All types' },
    { value: 'internal_transfer', label: 'Internal transfer' },
    { value: 'sepa', label: 'SEPA' },
    { value: 'sepa_instant', label: 'SEPA Instant' },
    { value: 'swift', label: 'SWIFT' },
    { value: 'deposit', label: 'Deposit' },
];

export const TYPE_LABEL: Record<string, string> = Object.fromEntries(PAYMENT_TYPES.filter((t) => t.value).map((t) => [t.value, t.label]));

export const ID_DOCUMENT_LABEL: Record<string, string> = {
    passport: 'Passport',
    national_id: 'National ID card',
    driving_licence: 'Driving licence',
    residence_permit: 'Residence permit',
};
