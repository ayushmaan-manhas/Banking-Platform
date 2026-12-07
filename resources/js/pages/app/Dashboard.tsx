import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Clock, CreditCard, LifeBuoy, Lock, Send, UserPlus, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Account, Card as BankCard, Transaction } from '@/lib/types';
import { cn, formatIban, money } from '@/lib/utils';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { CopyButton } from '@/components/app/CopyButton';
import { MirrorCard } from '@/components/app/MirrorCard';
import { MoneyCounter } from '@/components/app/MoneyCounter';
import { TransactionDrawer, TxRow } from '@/components/app/TransactionItem';
import { DESIGN_TONE } from '@/components/marketing/BankCard';

type Overview = {
    accounts: Account[];
    totals: { balance_minor: number; held_minor: number; available_minor: number; month_in_minor: number; month_out_minor: number };
    series: { date: string; in_minor: number; out_minor: number }[];
    recent: Transaction[];
    pending_count: number;
    cards: { active: number; total: number };
    open_tickets: number;
};

// Validated on the dark surface (dataviz validator): lime-600 for money in, brand violet for money out.
const IN_COLOR = '#65a30d';
const OUT_COLOR = '#9a72f8';

const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const compactEur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 });

function greeting(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.06 } },
};
const rise = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
};

export default function Dashboard() {
    const { user } = useAuth();
    const [selected, setSelected] = useState<Transaction | null>(null);

    const overview = useQuery({
        queryKey: ['overview'],
        queryFn: async () => (await api.get<Overview>('/overview')).data,
    });

    const cards = useQuery({
        queryKey: ['cards'],
        queryFn: async () => (await api.get<{ data: BankCard[] }>('/cards')).data.data,
    });

    const data = overview.data;
    const showcase = cards.data?.find((c) => c.status === 'active' || c.status === 'frozen') ?? cards.data?.find((c) => c.status === 'shipped' || c.status === 'requested');

    return (
        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
            <motion.div variants={rise} className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm text-ink-300">{greeting()},</p>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                        <span className="text-gradient">{user?.type === 'business' ? user.display_name : user?.first_name}</span>
                    </h1>
                </div>
                <div className="flex gap-2">
                    <QuickLink to="/app/send" icon={Send} label="Send" primary />
                    <QuickLink to="/app/payees" icon={UserPlus} label="Payees" />
                    <QuickLink to="/app/cards" icon={CreditCard} label="Cards" />
                </div>
            </motion.div>

            {data && (data.pending_count > 0 || data.open_tickets > 0) && (
                <motion.div variants={rise} className="flex flex-wrap gap-2">
                    {data.pending_count > 0 && (
                        <Link to="/app/transactions?status=pending" className="inline-flex items-center gap-2 rounded-full bg-warning-400/10 px-3 py-1.5 text-xs font-medium text-warning-400 ring-1 ring-warning-400/20 hover:bg-warning-400/15">
                            <Clock className="size-3.5" /> {data.pending_count} payment{data.pending_count === 1 ? '' : 's'} awaiting review
                        </Link>
                    )}
                    {data.open_tickets > 0 && (
                        <Link to="/app/support" className="inline-flex items-center gap-2 rounded-full bg-aqua-400/10 px-3 py-1.5 text-xs font-medium text-aqua-300 ring-1 ring-aqua-400/20 hover:bg-aqua-400/15">
                            <LifeBuoy className="size-3.5" /> {data.open_tickets} open support ticket{data.open_tickets === 1 ? '' : 's'}
                        </Link>
                    )}
                </motion.div>
            )}

            {/* Balance hero + card with mirror reflection */}
            <motion.div variants={rise}>
                <Card className="noise relative overflow-hidden">
                    <div aria-hidden className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.28),transparent_65%)]" />
                    <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/3 size-96 rounded-full bg-[radial-gradient(circle,rgb(34_211_238/0.14),transparent_65%)]" />
                    <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
                        <div>
                            <p className="text-sm text-ink-300">Available across all accounts</p>
                            {data ? (
                                <MoneyCounter minor={data.totals.available_minor} className="mt-2 block font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl" />
                            ) : (
                                <Skeleton className="mt-3 h-12 w-64" />
                            )}
                            <div className="mt-6 grid max-w-md grid-cols-3 gap-3">
                                <MiniStat label="Balance" value={data ? money(data.totals.balance_minor) : null} />
                                <MiniStat label="On hold" value={data ? money(data.totals.held_minor) : null} icon={<Lock className="size-3" />} />
                                <MiniStat label="Accounts" value={data ? String(data.accounts.length) : null} />
                            </div>
                            <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
                                <Flow label="In this month" value={data?.totals.month_in_minor} tone="in" />
                                <Flow label="Out this month" value={data?.totals.month_out_minor} tone="out" />
                            </div>
                        </div>

                        <div className="mx-auto w-full max-w-sm pb-20 lg:pb-24">
                            {cards.isLoading ? (
                                <Skeleton className="aspect-[1.586/1] w-full rounded-[22px]" />
                            ) : showcase ? (
                                <Link to="/app/cards" aria-label="Open cards">
                                    <MirrorCard
                                        holder={showcase.cardholder_name}
                                        last4={showcase.last4 ?? '••••'}
                                        expiry={showcase.expiry ?? '••/••'}
                                        label={`${showcase.type} debit`}
                                        tone={DESIGN_TONE[showcase.design] ?? 'violet'}
                                        frozen={showcase.status === 'frozen'}
                                    />
                                </Link>
                            ) : (
                                <Link to="/app/cards" className="grid aspect-[1.586/1] w-full place-items-center rounded-[22px] border border-dashed border-white/15 text-center text-sm text-ink-300 transition hover:border-brand-400/50 hover:text-white">
                                    <span>
                                        <CreditCard className="mx-auto mb-2 size-6" />
                                        Request your first card
                                    </span>
                                </Link>
                            )}
                        </div>
                    </div>
                </Card>
            </motion.div>

            <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <motion.div variants={rise}>
                    <CashflowChart series={data?.series} loading={overview.isLoading} />
                </motion.div>

                <motion.div variants={rise}>
                    <Card className="h-full">
                        <CardHeader title="Accounts" description="Your euro accounts and IBANs" actions={<Link to="/app/accounts" className="text-xs text-brand-200 hover:text-white">View all</Link>} />
                        <div className="space-y-2 p-3">
                            {overview.isLoading &&
                                Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
                            {data?.accounts.map((a) => (
                                <div key={a.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-brand-200">
                                                <Wallet className="size-4" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-white">{a.name}</p>
                                                <p className="flex items-center gap-1 font-mono text-xs text-ink-400">
                                                    {formatIban(a.iban)}
                                                    {a.iban && <CopyButton value={a.iban} label="IBAN copied" className="size-6" />}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-display text-sm font-semibold text-white tabular-nums">{money(a.available_minor)}</p>
                                            {a.status !== 'active' ? (
                                                <p className="text-[11px] text-warning-400 capitalize">{a.status}</p>
                                            ) : a.held_minor > 0 ? (
                                                <p className="text-[11px] text-ink-400">{money(a.held_minor)} on hold</p>
                                            ) : (
                                                <p className="text-[11px] text-ink-400">available</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </motion.div>
            </div>

            <motion.div variants={rise}>
                <Card>
                    <CardHeader
                        title="Recent activity"
                        description="Your latest payments and deposits"
                        actions={
                            <Link to="/app/transactions" className="inline-flex items-center gap-1 text-xs text-brand-200 hover:text-white">
                                All transactions <ArrowRight className="size-3.5" />
                            </Link>
                        }
                    />
                    <div className="p-2 sm:p-3">
                        {overview.isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="m-2 h-12" />)}
                        {data && data.recent.length === 0 && (
                            <EmptyState icon={<Send className="size-6" />} title="No activity yet" description="Payments you send and receive will appear here." />
                        )}
                        {data?.recent.map((tx) => <TxRow key={tx.id} tx={tx} onClick={() => setSelected(tx)} />)}
                    </div>
                </Card>
            </motion.div>

            <TransactionDrawer tx={selected} onClose={() => setSelected(null)} />
        </motion.div>
    );
}

function QuickLink({ to, icon: Icon, label, primary }: { to: string; icon: typeof Send; label: string; primary?: boolean }) {
    return (
        <Link
            to={to}
            className={cn(
                'group inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition',
                primary ? 'bg-brand-gradient text-white shadow-glow hover:brightness-110' : 'glass text-ink-100 hover:bg-white/10',
            )}
        >
            <Icon className="size-4 transition-transform group-hover:-translate-y-0.5" /> {label}
        </Link>
    );
}

function MiniStat({ label, value, icon }: { label: string; value: string | null; icon?: ReactNode }) {
    return (
        <div className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
            <p className="flex items-center gap-1 text-[11px] text-ink-400">
                {icon}
                {label}
            </p>
            {value === null ? <Skeleton className="mt-1.5 h-4 w-16" /> : <p className="mt-0.5 truncate text-sm font-semibold text-white tabular-nums">{value}</p>}
        </div>
    );
}

function Flow({ label, value, tone }: { label: string; value: number | undefined; tone: 'in' | 'out' }) {
    const Icon = tone === 'in' ? ArrowDownLeft : ArrowUpRight;
    return (
        <div className="flex items-center gap-3">
            <span className={cn('grid size-9 place-items-center rounded-xl', tone === 'in' ? 'bg-success-500/12 text-success-400' : 'bg-brand-500/15 text-brand-200')}>
                <Icon className="size-4" />
            </span>
            <div>
                <p className="text-[11px] text-ink-400">{label}</p>
                {value === undefined ? <Skeleton className="mt-1 h-4 w-20" /> : <p className="text-sm font-semibold text-white tabular-nums">{money(value)}</p>}
            </div>
        </div>
    );
}

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-xl border border-white/10 bg-ink-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
            <p className="mb-1 font-medium text-white">{dayLabel.format(new Date(String(label)))}</p>
            {payload.map((p) => (
                <p key={p.dataKey as string} className="flex items-center gap-2 text-ink-200">
                    <span className="size-2 rounded-full" style={{ background: p.color }} />
                    <span className="w-16">{p.dataKey === 'in_minor' ? 'Money in' : 'Money out'}</span>
                    <span className="ml-auto font-medium text-white tabular-nums">{money(Number(p.value))}</span>
                </p>
            ))}
        </div>
    );
}

/** 30-day money in / out. One axis (same unit), legend + hover tooltip, table view for screen readers and exact numbers. */
function CashflowChart({ series, loading }: { series?: Overview['series']; loading: boolean }) {
    const [view, setView] = useState<'chart' | 'table'>('chart');
    const totals = useMemo(
        () => ({ in: series?.reduce((s, d) => s + d.in_minor, 0) ?? 0, out: series?.reduce((s, d) => s + d.out_minor, 0) ?? 0 }),
        [series],
    );

    return (
        <Card className="h-full">
            <CardHeader
                title="Cash flow"
                description="Completed money in and out, last 30 days"
                actions={<Tabs value={view} onChange={setView} items={[{ value: 'chart', label: 'Chart' }, { value: 'table', label: 'Table' }]} />}
            />
            <div className="px-5 pt-4 sm:px-6">
                <div className="flex flex-wrap gap-5 text-xs text-ink-300">
                    <span className="flex items-center gap-2">
                        <span className="h-0.5 w-4 rounded-full" style={{ background: IN_COLOR }} /> Money in <span className="font-semibold text-white tabular-nums">{money(totals.in)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                        <span className="h-0.5 w-4 rounded-full" style={{ background: OUT_COLOR }} /> Money out <span className="font-semibold text-white tabular-nums">{money(totals.out)}</span>
                    </span>
                </div>
            </div>
            {loading || !series ? (
                <div className="p-6">
                    <Skeleton className="h-60 w-full" />
                </div>
            ) : view === 'chart' ? (
                <div className="h-64 px-2 pt-2 pb-4 sm:h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={series} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                            <defs>
                                <linearGradient id="cf-in" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={IN_COLOR} stopOpacity={0.14} />
                                    <stop offset="100%" stopColor={IN_COLOR} stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="cf-out" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={OUT_COLOR} stopOpacity={0.14} />
                                    <stop offset="100%" stopColor={OUT_COLOR} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke="rgb(255 255 255 / 0.06)" vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(d: string) => dayLabel.format(new Date(d))}
                                tick={{ fill: '#6b76a3', fontSize: 11 }}
                                axisLine={false}
                                tickLine={false}
                                minTickGap={28}
                            />
                            <YAxis tickFormatter={(v: number) => compactEur.format(v / 100)} tick={{ fill: '#6b76a3', fontSize: 11 }} axisLine={false} tickLine={false} width={64} />
                            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(255 255 255 / 0.15)', strokeWidth: 1 }} />
                            <Area type="monotone" dataKey="in_minor" stroke={IN_COLOR} strokeWidth={2} fill="url(#cf-in)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#0e111b' }} />
                            <Area type="monotone" dataKey="out_minor" stroke={OUT_COLOR} strokeWidth={2} fill="url(#cf-out)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#0e111b' }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <div className="max-h-72 overflow-y-auto px-5 py-3 sm:px-6">
                    <table className="w-full text-sm">
                        <caption className="sr-only">Money in and out per day, last 30 days</caption>
                        <thead>
                            <tr className="text-left text-xs text-ink-400">
                                <th className="py-2 font-medium">Day</th>
                                <th className="py-2 text-right font-medium">Money in</th>
                                <th className="py-2 text-right font-medium">Money out</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...series].reverse().map((d) => (
                                <tr key={d.date} className="border-t border-white/5">
                                    <td className="py-2 text-ink-200">{dayLabel.format(new Date(d.date))}</td>
                                    <td className="py-2 text-right text-ink-100 tabular-nums">{d.in_minor ? money(d.in_minor) : '—'}</td>
                                    <td className="py-2 text-right text-ink-100 tabular-nums">{d.out_minor ? money(d.out_minor) : '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </Card>
    );
}
