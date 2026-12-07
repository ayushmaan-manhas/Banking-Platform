import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { Check, FileText, Lock, Monitor, MousePointer2, Smartphone, Snowflake, Globe, ShieldCheck } from 'lucide-react';
import { cn, formatIban, initials, maskIban, money } from '@/lib/utils';
import { BankCardFace } from './BankCard';
import { Logo } from './Logo';
import { EASE_OUT } from './motion';

/*
 * Small, static-data mock-ups of real BankTech screens, used to illustrate features on the
 * marketing pages. Names and amounts are examples; nothing here talks to the API.
 */

/** ISO 13616 example IBAN (passes mod-97). */
const EXAMPLE_IBAN = 'DE89370400440532013000';

/** Runs `tick` every `ms` while the element is on screen. */
function useCycle(ms: number, tick: () => void) {
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInView(ref, { margin: '-10% 0px' });
    const tickRef = useRef(tick);
    tickRef.current = tick;

    useEffect(() => {
        if (!inView) return;
        const id = window.setInterval(() => tickRef.current(), ms);
        return () => window.clearInterval(id);
    }, [inView, ms]);

    return ref;
}

export function MockWindow({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
    return (
        <div className={cn('overflow-hidden rounded-2xl border border-white/10 bg-ink-900/85 shadow-glass backdrop-blur', className)}>
            <div className="flex items-center gap-1.5 border-b border-white/5 px-4 py-2.5">
                <span className="size-2.5 rounded-full bg-danger-400/70" />
                <span className="size-2.5 rounded-full bg-warning-400/70" />
                <span className="size-2.5 rounded-full bg-success-400/70" />
                <span className="ml-2 truncate text-[11px] text-ink-400">{title}</span>
            </div>
            <div className="p-4 sm:p-5">{children}</div>
        </div>
    );
}

/* ------------------------------------------------------------------ feature tiles */

export function IbanCheckVisual() {
    const chars = formatIban(EXAMPLE_IBAN).split('');
    return (
        <div className="rounded-2xl border border-white/10 bg-ink-950/50 p-5">
            <div className="flex flex-wrap font-mono text-lg text-white sm:text-2xl" aria-label={formatIban(EXAMPLE_IBAN)}>
                {chars.map((c, i) => (
                    <motion.span
                        key={i}
                        aria-hidden
                        initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.03, duration: 0.4 }}
                        className={cn(c === ' ' ? 'w-[0.45em]' : 'w-[0.62em] text-center', i < 2 ? 'text-aqua-300' : i < 4 ? 'text-brand-300' : '')}
                    >
                        {c}
                    </motion.span>
                ))}
            </div>
            <ol className="mt-5 space-y-2 text-xs text-ink-300 sm:text-sm">
                <li>
                    <span className="mr-2 text-ink-500">1</span>Move <span className="text-aqua-300">DE</span>
                    <span className="text-brand-300">89</span> to the end
                </li>
                <li>
                    <span className="mr-2 text-ink-500">2</span>Turn letters into numbers: D = 13, E = 14
                </li>
                <li className="break-all">
                    <span className="mr-2 text-ink-500">3</span>
                    <span className="font-mono">370400440532013000131489</span> mod 97 = <span className="font-semibold text-success-400">1 ✓</span>
                </li>
            </ol>
        </div>
    );
}

export function CardStackVisual() {
    const [frozen, setFrozen] = useState(false);
    const ref = useCycle(2400, () => setFrozen((f) => !f));
    return (
        <div ref={ref} className="space-y-4">
            <div className="relative mx-auto h-36 max-w-[260px]">
                <div className="absolute top-5 left-0 w-[78%] -rotate-[8deg] opacity-60">
                    <BankCardFace size="sm" tone="graphite" holder="Alex Morgan" last4="7781" />
                </div>
                <motion.div className="absolute top-0 right-0 w-[78%] rotate-[5deg]" whileHover={{ rotate: 0, y: -6 }}>
                    <BankCardFace size="sm" tone="aqua" frozen={frozen} />
                </motion.div>
            </div>
            <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-950/50 px-3 py-2">
                    <span className="flex items-center gap-2 text-ink-200">
                        <Snowflake className="size-3.5 text-aqua-300" /> Freeze card
                    </span>
                    <span className={cn('relative h-5 w-9 rounded-full transition-colors', frozen ? 'bg-brand-gradient' : 'bg-white/10')}>
                        <span className={cn('absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-transform', frozen && 'translate-x-4')} />
                    </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-950/50 px-3 py-2">
                    <span className="text-ink-200">Daily limit</span>
                    <span className="font-medium text-white tabular-nums">{money(150000)}</span>
                </div>
            </div>
        </div>
    );
}

export function QuoteVisual() {
    return (
        <div className="rounded-2xl border border-white/10 bg-ink-950/50 p-4 text-sm">
            <div className="mb-3 flex items-center justify-between text-[11px] tracking-widest text-ink-400 uppercase">
                <span>Example quote</span>
                <span className="rounded-full bg-aqua-400/10 px-2 py-0.5 text-aqua-300 normal-case tracking-normal">SEPA</span>
            </div>
            <div className="space-y-2">
                <div className="flex justify-between text-ink-300">
                    <span>Amount</span>
                    <span className="text-white tabular-nums">{money(25000)}</span>
                </div>
                <div className="flex justify-between text-ink-300">
                    <span>Fee</span>
                    <span className="text-white tabular-nums">{money(100)}</span>
                </div>
            </div>
            <div className="mt-3 flex justify-between border-t border-dashed border-white/10 pt-3 font-semibold text-white">
                <span>You pay</span>
                <span className="tabular-nums">{money(25100)}</span>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-ink-400">
                <Lock className="size-3.5" /> Confirm with your PIN
            </div>
        </div>
    );
}

export function ApprovalVisual() {
    const [approved, setApproved] = useState(false);
    const ref = useCycle(2600, () => setApproved((a) => !a));
    return (
        <div ref={ref} className="space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-950/50 p-3">
                <span className="grid size-9 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white">{initials('Lena Fischer')}</span>
                <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-white">Lena Fischer</div>
                    <div className="text-[11px] text-ink-400">SEPA · {money(-25000)}</div>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                        key={approved ? 'a' : 'p'}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.25 }}
                        className={cn(
                            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium',
                            approved ? 'bg-success-500/15 text-success-400' : 'bg-warning-400/15 text-warning-400',
                        )}
                    >
                        <span className={cn('size-1.5 rounded-full', approved ? 'bg-success-400' : 'animate-pulse bg-warning-400')} />
                        {approved ? 'Approved' : 'Pending'}
                    </motion.span>
                </AnimatePresence>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-medium">
                <span className={cn('rounded-lg py-1.5 transition-colors', approved ? 'bg-success-500 text-ink-950' : 'bg-success-500/15 text-success-400')}>Approve</span>
                <span className="rounded-lg bg-danger-500/15 py-1.5 text-danger-400">Reject</span>
                <span className="rounded-lg bg-white/5 py-1.5 text-ink-200">Cancel</span>
            </div>
        </div>
    );
}

export function LedgerVisual() {
    const rows = [
        { account: 'Your current account', amount: -25100 },
        { account: 'SEPA clearing', amount: 25000 },
        { account: 'Fee revenue', amount: 100 },
    ];
    return (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/50 text-xs sm:text-sm">
            {rows.map((row, i) => (
                <motion.div
                    key={row.account}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + i * 0.12, ease: EASE_OUT, duration: 0.6 }}
                    className="flex items-center justify-between border-b border-white/5 px-4 py-2.5"
                >
                    <span className="text-ink-200">{row.account}</span>
                    <span className={cn('font-medium tabular-nums', row.amount < 0 ? 'text-danger-400' : 'text-success-400')}>{money(row.amount, { sign: true })}</span>
                </motion.div>
            ))}
            <div className="flex items-center justify-between bg-white/[0.03] px-4 py-2.5 font-semibold text-white">
                <span className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-success-400" /> Sum of entries
                </span>
                <span className="tabular-nums">{money(0)}</span>
            </div>
        </div>
    );
}

export function ClientsVisual() {
    const clients = [
        { icon: Monitor, name: 'Web app', note: 'Refresh token in an httpOnly, SameSite=Strict cookie' },
        { icon: Smartphone, name: 'Mobile app', note: 'Refresh token in the JSON body, kept in secure storage' },
    ];
    return (
        <div className="grid items-center gap-4 sm:grid-cols-[1fr_72px_1fr]">
            <div className="space-y-3">
                {clients.map((c) => (
                    <div key={c.name} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-ink-950/50 p-3.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-aqua-300">
                            <c.icon className="size-4.5" />
                        </span>
                        <span className="block">
                            <span className="block text-sm font-medium text-white">{c.name}</span>
                            <span className="block text-xs text-ink-400">{c.note}</span>
                        </span>
                    </div>
                ))}
            </div>
            <svg aria-hidden viewBox="0 0 72 120" preserveAspectRatio="none" className="hidden h-28 w-full sm:block">
                <path className="bt-dash" d="M0 30 C 40 30, 36 60, 72 60" stroke="#9a72f8" strokeWidth="1.5" fill="none" />
                <path className="bt-dash" d="M0 90 C 40 90, 36 60, 72 60" stroke="#22d3ee" strokeWidth="1.5" fill="none" />
            </svg>
            <div className="rounded-2xl border border-brand-400/30 bg-brand-500/10 p-4">
                <div className="flex items-center gap-2 font-mono text-sm text-white">
                    <Globe className="size-4 text-brand-300" /> /api/v1
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-300">Same endpoints, same JSON. The client names itself with an X-Client header and the server picks where the refresh token goes.</p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                    {['RS256', 'Versioned', 'Rate-limited', 'Idempotent'].map((t) => (
                        <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-ink-200">
                            {t}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ "how it works" steps */

export function RegisterVisual() {
    const fields = [
        ['Full name', 'Alex Morgan'],
        ['Email', 'alex@example.com'],
        ['Country of residence', 'Germany · SEPA'],
    ];
    return (
        <MockWindow title="banktech · Open an account">
            <div className="space-y-3">
                {fields.map(([label, value]) => (
                    <div key={label}>
                        <div className="text-[11px] text-ink-400">{label}</div>
                        <div className="mt-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white">{value}</div>
                    </div>
                ))}
                <div className="flex items-center gap-3 rounded-lg border border-dashed border-brand-400/40 bg-brand-500/10 px-3 py-2.5 text-sm">
                    <FileText className="size-4 text-brand-300" />
                    <span className="flex-1 text-white">passport.pdf</span>
                    <span className="text-xs text-ink-400">1.2 MB</span>
                    <Check className="size-4 text-success-400" />
                </div>
                <div className="rounded-lg bg-brand-gradient py-2.5 text-center text-sm font-medium text-white">Submit application</div>
            </div>
        </MockWindow>
    );
}

export function ReviewVisual() {
    const rows = [
        { name: 'Alex Morgan', kind: 'Personal', active: true },
        { name: 'Nordlicht GmbH', kind: 'Business', active: false },
        { name: 'Sofia Rossi', kind: 'Personal', active: false },
    ];
    return (
        <MockWindow title="Admin · Registration requests">
            <div className="space-y-2.5">
                {rows.map((r) => (
                    <div key={r.name} className={cn('flex items-center gap-3 rounded-xl border px-3 py-2.5', r.active ? 'border-brand-400/40 bg-brand-500/10' : 'border-white/5 bg-white/[0.02]')}>
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white">{initials(r.name)}</span>
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm text-white">{r.name}</div>
                            <div className="text-[11px] text-ink-400">{r.kind} · ID uploaded</div>
                        </div>
                        {r.active ? (
                            <div className="relative flex gap-1.5">
                                <span className="rounded-lg bg-success-500 px-2.5 py-1 text-[11px] font-semibold text-ink-950">Approve</span>
                                <span className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-ink-200">Decline</span>
                                <motion.span
                                    aria-hidden
                                    className="absolute top-4 left-6"
                                    animate={{ x: [22, 0, 0, 22], y: [16, 0, 0, 16], scale: [1, 1, 0.85, 1] }}
                                    transition={{ duration: 3, repeat: Infinity, times: [0, 0.4, 0.5, 1], ease: 'easeInOut' }}
                                >
                                    <MousePointer2 className="size-5 fill-white text-ink-950" />
                                </motion.span>
                            </div>
                        ) : (
                            <span className="text-[11px] text-ink-400">Waiting</span>
                        )}
                    </div>
                ))}
            </div>
        </MockWindow>
    );
}

export function IbanVisual() {
    return (
        <MockWindow title="Inbox">
            <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <Logo compact />
                <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">Your BankTech account is ready</div>
                    <div className="truncate text-[11px] text-ink-400">no-reply@banktech.test</div>
                </div>
            </div>
            <p className="mt-3 text-sm text-ink-300">Hi Alex, your application was approved. Your EUR current account is open:</p>
            <div className="mt-3 rounded-xl border border-white/10 bg-ink-950/60 p-3">
                <div className="text-[10px] tracking-widest text-ink-400 uppercase">IBAN</div>
                <div className="mt-1 font-mono text-sm text-white sm:text-base">{formatIban(EXAMPLE_IBAN)}</div>
            </div>
            <div className="mt-4 inline-flex rounded-lg bg-brand-gradient px-3 py-1.5 text-xs font-medium text-white">Sign in and set your PIN</div>
        </MockWindow>
    );
}

const RAILS = [
    { name: 'Internal', fee: 0 },
    { name: 'SEPA', fee: 100 },
    { name: 'Instant', fee: 250 },
    { name: 'SWIFT', fee: 1524 },
];

export function TransferVisual() {
    const [active, setActive] = useState(2);
    const ref = useCycle(1900, () => setActive((a) => (a + 1) % RAILS.length));
    return (
        <div ref={ref}>
            <MockWindow title="Send money">
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/[0.04] p-1 text-center text-[11px]">
                    {RAILS.map((rail, i) => (
                        <div key={rail.name} className={cn('relative rounded-lg py-1.5 transition-colors', i === active ? 'text-white' : 'text-ink-400')}>
                            {i === active && <motion.span layoutId="bt-rail-pill" className="absolute inset-0 rounded-lg bg-white/10" transition={{ type: 'spring', damping: 30, stiffness: 380 }} />}
                            <span className="relative">{rail.name}</span>
                        </div>
                    ))}
                </div>
                <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                        <div className="text-[11px] text-ink-400">To</div>
                        <div className="text-sm text-white">Lena Fischer</div>
                        <div className="font-mono text-[11px] text-ink-400">{maskIban('DE02120300000000202051')}</div>
                    </div>
                    <div className="text-right">
                        <div className="text-[11px] text-ink-400">Amount</div>
                        <div className="font-display text-2xl font-semibold text-white tabular-nums">{money(24000)}</div>
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 px-3 py-2 text-xs">
                    <span className="text-ink-300">Fee, shown before you confirm</span>
                    <span className="font-medium text-white tabular-nums">{money(RAILS[active].fee)}</span>
                </div>
                <div className="mt-4 flex items-center justify-center gap-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <span key={i} className={cn('size-3 rounded-full', i < 4 ? 'bg-brand-400' : 'bg-white/15')} />
                    ))}
                </div>
                <div className="mt-2 text-center text-[11px] text-ink-400">Enter your PIN to confirm</div>
            </MockWindow>
        </div>
    );
}

export function CardControlsVisual() {
    const [frozen, setFrozen] = useState(false);
    const ref = useCycle(2200, () => setFrozen((f) => !f));
    return (
        <div ref={ref}>
            <MockWindow title="Cards">
                <div className="mx-auto max-w-[300px]">
                    <BankCardFace size="sm" frozen={frozen} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
                    <span className={cn('flex flex-col items-center gap-1 rounded-xl border py-2 transition-colors', frozen ? 'border-aqua-400/40 bg-aqua-400/10 text-aqua-300' : 'border-white/10 text-ink-200')}>
                        <Snowflake className="size-4" /> {frozen ? 'Unfreeze' : 'Freeze'}
                    </span>
                    <span className="flex flex-col items-center gap-1 rounded-xl border border-white/10 py-2 text-ink-200">
                        <ShieldCheck className="size-4" /> Limits
                    </span>
                    <span className="flex flex-col items-center gap-1 rounded-xl border border-white/10 py-2 text-ink-200">
                        <Lock className="size-4" /> Reveal
                    </span>
                </div>
            </MockWindow>
        </div>
    );
}
