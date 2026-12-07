import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
    Activity,
    ArrowLeftRight,
    ArrowRight,
    CheckCircle2,
    CreditCard,
    Inbox,
    Landmark,
    LifeBuoy,
    PiggyBank,
    ShieldAlert,
    TrendingUp,
    UserCheck,
    Users,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn, money, timeAgo } from '@/lib/utils';
import { Card, CardBody, CardHeader, EmptyState, PageHeader, Skeleton, Stat } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { FeesChart, Legend, VolumeChart } from '@/components/admin/charts';
import { TransactionDrawer } from '@/components/admin/TransactionDrawer';
import type { DashboardData, QueueCounts } from '@/components/admin/types';

const QUEUES: { key: keyof QueueCounts; label: string; to: string; icon: typeof Users; hint: string }[] = [
    { key: 'registrations', label: 'Registrations', to: '/admin/registrations', icon: UserCheck, hint: 'applications to review' },
    { key: 'transactions', label: 'Payments', to: '/admin/transactions?status=pending', icon: ArrowLeftRight, hint: 'awaiting a decision' },
    { key: 'payees', label: 'Payees', to: '/admin/payees', icon: Users, hint: 'new beneficiaries' },
    { key: 'cards', label: 'Card requests', to: '/admin/cards', icon: CreditCard, hint: 'to issue or reject' },
    { key: 'tickets', label: 'Support', to: '/admin/tickets', icon: LifeBuoy, hint: 'open tickets' },
    { key: 'messages', label: 'Contact inbox', to: '/admin/messages', icon: Inbox, hint: 'unread messages' },
];

const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export default function AdminDashboard() {
    const { user } = useAuth();
    const [openTx, setOpenTx] = useState<string | null>(null);

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['admin', 'dashboard'],
        queryFn: async () => (await api.get<DashboardData>('/admin/dashboard')).data,
        refetchInterval: 60_000,
    });

    if (isError) {
        return (
            <Card>
                <EmptyState icon={<ShieldAlert className="size-6" />} title="Dashboard unavailable" description={errorMessage(error)} />
            </Card>
        );
    }

    const totalQueue = data ? Object.values(data.queues).reduce((s, n) => s + n, 0) : 0;

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Operations"
                title={`${greeting()}, ${user?.first_name ?? 'admin'}`}
                description={data ? (totalQueue ? `${totalQueue} item${totalQueue === 1 ? '' : 's'} waiting for review across all queues.` : 'All review queues are clear.') : 'Loading the latest figures…'}
            />

            {/* KPI tiles */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {isLoading || !data ? (
                    Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[116px] rounded-2xl" />)
                ) : (
                    <>
                        <Stat label="Customers" value={data.customers.total} hint={`${data.customers.active} active · +${data.customers.new_this_month} this month`} icon={<Users className="size-5" />} tone="brand" />
                        <Stat
                            label="Customer balances"
                            value={money(data.money.customer_balances_minor)}
                            hint={`${money(data.money.held_minor)} on hold · ${data.money.accounts} accounts`}
                            icon={<PiggyBank className="size-5" />}
                            tone="success"
                        />
                        <Stat label="Fee revenue" value={money(data.money.fee_revenue_minor)} hint={`${money(data.money.fees_30d_minor)} in the last 30 days`} icon={<Landmark className="size-5" />} tone="warning" />
                        <Stat label="30-day volume" value={money(data.money.volume_30d_minor)} hint="Completed outgoing payments" icon={<TrendingUp className="size-5" />} />
                    </>
                )}
            </div>

            {/* Review queues */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                {QUEUES.map((q, i) => {
                    const count = data?.queues[q.key] ?? 0;
                    return (
                        <motion.div key={q.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.35 }}>
                            <Link
                                to={q.to}
                                className={cn(
                                    'group glass relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-white/20',
                                    count > 0 && 'ring-1 ring-warning-400/25',
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <q.icon className={cn('size-4.5', count > 0 ? 'text-warning-400' : 'text-ink-400')} />
                                    <ArrowRight className="size-3.5 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                                </div>
                                <div className="mt-4">
                                    <div className="font-display text-2xl font-semibold text-white tabular-nums">{data ? count : '–'}</div>
                                    <div className="text-xs font-medium text-ink-200">{q.label}</div>
                                    <div className="text-[11px] text-ink-500">{q.hint}</div>
                                </div>
                            </Link>
                        </motion.div>
                    );
                })}
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                {/* Money movement chart */}
                <Card className="xl:col-span-2">
                    <CardHeader title="Money movement" description="Completed payments per day, last 30 days" actions={<Legend />} />
                    <CardBody>{data ? <VolumeChart series={data.series} /> : <Skeleton className="h-72 w-full" />}</CardBody>
                    <div className="border-t border-white/5 px-5 pt-4 pb-2 sm:px-6">
                        <div className="flex items-baseline justify-between">
                            <h4 className="text-sm font-medium text-white">Fees earned per day</h4>
                            <span className="text-xs text-ink-400">{data ? money(data.money.fees_30d_minor) : '—'} total</span>
                        </div>
                        {data ? <FeesChart series={data.series} /> : <Skeleton className="mt-2 h-40 w-full" />}
                    </div>
                </Card>

                {/* Ledger integrity + system accounts */}
                <div className="space-y-6">
                    <Card className="relative overflow-hidden">
                        {data?.ledger.balanced && <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-success-500/10 blur-3xl" />}
                        <CardHeader
                            title="Ledger integrity"
                            description="Live check: every journal sums to zero and every balance equals its entries."
                            actions={
                                data ? (
                                    data.ledger.balanced ? (
                                        <Badge tone="success" dot>
                                            Balanced
                                        </Badge>
                                    ) : (
                                        <Badge tone="danger" dot>
                                            Mismatch
                                        </Badge>
                                    )
                                ) : undefined
                            }
                        />
                        <CardBody className="grid grid-cols-3 gap-3 text-center">
                            {[
                                ['Entries', data?.ledger.entries.toLocaleString('de-DE')],
                                ['Ledger sum', data ? money(data.ledger.ledger_sum_minor) : undefined],
                                ['Mismatched', data?.ledger.mismatched_accounts],
                            ].map(([label, value]) => (
                                <div key={String(label)} className="rounded-xl bg-white/[0.03] px-2 py-3">
                                    <div className="font-display text-lg font-semibold text-white tabular-nums">{value ?? '–'}</div>
                                    <div className="text-[11px] text-ink-400">{label}</div>
                                </div>
                            ))}
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader title="System accounts" description="Bank-owned side of every journal" />
                        <ul className="divide-y divide-white/5">
                            {(data?.system_accounts ?? []).map((a) => (
                                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                                    <div className="min-w-0">
                                        <div className="truncate text-sm text-white">{a.name}</div>
                                        <div className="font-mono text-[11px] text-ink-500">{a.system_code}</div>
                                    </div>
                                    <span className={cn('text-sm font-medium tabular-nums', a.balance_minor < 0 ? 'text-ink-200' : 'text-white')}>{money(a.balance_minor)}</span>
                                </li>
                            ))}
                            {!data &&
                                Array.from({ length: 4 }).map((_, i) => (
                                    <li key={i} className="px-5 py-3 sm:px-6">
                                        <Skeleton className="h-8 w-full" />
                                    </li>
                                ))}
                        </ul>
                    </Card>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader
                        title="Oldest pending payments"
                        description="First in, first out"
                        actions={
                            <Link to="/admin/transactions?status=pending" className="text-xs font-medium text-brand-200 hover:underline">
                                Open queue
                            </Link>
                        }
                    />
                    {data && data.pending.length === 0 ? (
                        <EmptyState icon={<CheckCircle2 className="size-6" />} title="Nothing pending" description="Every payment has a decision." />
                    ) : (
                        <ul className="divide-y divide-white/5">
                            {(data?.pending ?? []).map((tx) => (
                                <li key={tx.id}>
                                    <button onClick={() => setOpenTx(tx.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-white/[0.03] sm:px-6">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning-400/12 text-warning-400">
                                            <ArrowLeftRight className="size-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium text-white">
                                                {tx.user?.name ?? '—'} → {tx.counterparty.name ?? '—'}
                                            </span>
                                            <span className="block text-xs text-ink-400">
                                                {tx.type_label} · {tx.reference} · {timeAgo(tx.created_at)}
                                            </span>
                                        </span>
                                        <span className="text-sm font-semibold text-white tabular-nums">{money(tx.amount_minor)}</span>
                                    </button>
                                </li>
                            ))}
                            {!data &&
                                Array.from({ length: 4 }).map((_, i) => (
                                    <li key={i} className="px-5 py-3 sm:px-6">
                                        <Skeleton className="h-9 w-full" />
                                    </li>
                                ))}
                        </ul>
                    )}
                </Card>

                <Card>
                    <CardHeader
                        title="Recent activity"
                        description="From the append-only audit log"
                        actions={
                            <Link to="/admin/audit" className="text-xs font-medium text-brand-200 hover:underline">
                                Audit log
                            </Link>
                        }
                    />
                    <ol className="relative px-5 py-4 sm:px-6">
                        <span aria-hidden className="absolute top-6 bottom-6 left-[29px] w-px bg-white/10 sm:left-[33px]" />
                        {(data?.activity ?? []).map((a) => (
                            <li key={a.id} className="relative flex items-start gap-3 py-2">
                                <span className="relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ink-800 ring-1 ring-white/10">
                                    <Activity className="size-3 text-brand-200" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm text-white">
                                        <span className="font-mono text-xs text-aqua-300">{a.action}</span>
                                        {a.subject_type && <span className="text-ink-400"> · {a.subject_type}</span>}
                                    </div>
                                    <div className="text-xs text-ink-400">
                                        {a.actor} · {timeAgo(a.created_at)}
                                    </div>
                                </div>
                            </li>
                        ))}
                        {!data && <Skeleton className="h-40 w-full" />}
                    </ol>
                </Card>
            </div>

            <TransactionDrawer id={openTx} onClose={() => setOpenTx(null)} />
        </div>
    );
}
