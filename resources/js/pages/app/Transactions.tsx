import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { api, type Paginated } from '@/lib/api';
import { useAppConfig } from '@/lib/queries';
import type { Account, Transaction } from '@/lib/types';
import { cn, money } from '@/lib/utils';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Field';
import { Pagination } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { TransactionDrawer, TxRow } from '@/components/app/TransactionItem';

const dayHeading = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function useDebounced<T>(value: T, ms = 350): T {
    const [v, setV] = useState(value);
    useEffect(() => {
        const id = setTimeout(() => setV(value), ms);
        return () => clearTimeout(id);
    }, [value, ms]);
    return v;
}

export default function Transactions() {
    const [params, setParams] = useSearchParams();
    const [selected, setSelected] = useState<Transaction | null>(null);
    // Open the panel when we arrive with filters in the URL (e.g. "?status=pending" from the dashboard).
    const [showFilters, setShowFilters] = useState(() => ['account_id', 'status', 'type', 'from', 'to'].some((k) => params.get(k)));
    const [search, setSearch] = useState(params.get('q') ?? '');
    const q = useDebounced(search);
    const config = useAppConfig();

    const filters = {
        account_id: params.get('account_id') ?? '',
        status: params.get('status') ?? '',
        direction: params.get('direction') ?? '',
        type: params.get('type') ?? '',
        from: params.get('from') ?? '',
        to: params.get('to') ?? '',
    };
    const page = Number(params.get('page') ?? 1);

    const set = (key: string, value: string) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        setParams(next, { replace: true });
    };

    useEffect(() => {
        if ((params.get('q') ?? '') !== q) set('q', q);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    const accounts = useQuery({
        queryKey: ['accounts'],
        queryFn: async () => (await api.get<{ data: Account[] }>('/accounts')).data.data,
    });

    const list = useQuery({
        queryKey: ['transactions', { ...filters, q, page }],
        queryFn: async () => {
            const query = Object.fromEntries(Object.entries({ ...filters, q, page: String(page), per_page: '20' }).filter(([, v]) => v));
            return (await api.get<Paginated<Transaction>>('/transactions', { params: query })).data;
        },
        placeholderData: keepPreviousData,
    });

    // Group rows by calendar day, like a banking app statement.
    const groups = useMemo(() => {
        const map = new Map<string, Transaction[]>();
        for (const tx of list.data?.data ?? []) {
            const key = new Date(tx.created_at).toDateString();
            map.set(key, [...(map.get(key) ?? []), tx]);
        }
        return [...map.entries()];
    }, [list.data]);

    const activeFilters = Object.entries(filters).filter(([, v]) => v).length + (q ? 1 : 0);

    return (
        <div>
            <PageHeader eyebrow="Activity" title="Transactions" description="Everything that moved on your accounts. Click a payment for details, to cancel it while pending, or to ask us about it." />

            <Card className="mb-5 p-4">
                <div className="flex flex-wrap items-center gap-3">
                    <Tabs
                        value={(filters.direction || 'all') as 'all' | 'in' | 'out'}
                        onChange={(v) => set('direction', v === 'all' ? '' : v)}
                        items={[
                            { value: 'all', label: 'All' },
                            { value: 'in', label: 'Money in' },
                            { value: 'out', label: 'Money out' },
                        ]}
                    />
                    <div className="min-w-48 flex-1">
                        <Input
                            aria-label="Search transactions"
                            placeholder="Search name, reference or description"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            leading={<Search className="size-4" />}
                            trailing={
                                search ? (
                                    <button onClick={() => setSearch('')} aria-label="Clear search" className="rounded p-1 hover:bg-white/10">
                                        <X className="size-3.5" />
                                    </button>
                                ) : undefined
                            }
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters((v) => !v)}
                        className={cn('inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm transition', showFilters ? 'border-brand-400/50 bg-brand-500/10 text-white' : 'border-white/10 text-ink-200 hover:bg-white/5')}
                        aria-expanded={showFilters}
                    >
                        <SlidersHorizontal className="size-4" /> Filters
                        {activeFilters > 0 && <span className="rounded-full bg-brand-500/30 px-1.5 text-[11px] text-brand-100">{activeFilters}</span>}
                    </button>
                </div>

                {showFilters && (
                    <div className="mt-4 grid gap-3 border-t border-white/5 pt-4 sm:grid-cols-2 lg:grid-cols-5">
                        <Select
                            label="Account"
                            value={filters.account_id}
                            onChange={(e) => set('account_id', e.target.value)}
                            placeholder="All accounts"
                            options={(accounts.data ?? []).map((a) => ({ value: a.id, label: a.name }))}
                        />
                        <Select
                            label="Status"
                            value={filters.status}
                            onChange={(e) => set('status', e.target.value)}
                            placeholder="Any status"
                            options={['pending', 'completed', 'rejected', 'cancelled', 'reversed'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
                        />
                        <Select
                            label="Type"
                            value={filters.type}
                            onChange={(e) => set('type', e.target.value)}
                            placeholder="Any type"
                            options={[...(config.data?.payment_types ?? []).map((t) => ({ value: t.value, label: t.label })), { value: 'deposit', label: 'Deposit' }]}
                        />
                        <Input label="From" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => set('from', e.target.value)} />
                        <Input label="To" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => set('to', e.target.value)} />
                        {activeFilters > 0 && (
                            <button
                                onClick={() => {
                                    setSearch('');
                                    setParams(new URLSearchParams(), { replace: true });
                                }}
                                className="justify-self-start text-xs text-brand-200 hover:text-white sm:col-span-2 lg:col-span-5"
                            >
                                Clear all filters
                            </button>
                        )}
                    </div>
                )}
            </Card>

            <Card className={cn('transition-opacity', list.isFetching && !list.isLoading && 'opacity-70')}>
                {list.isLoading && (
                    <div className="space-y-2 p-4">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <Skeleton key={i} className="h-12" />
                        ))}
                    </div>
                )}

                {list.data && list.data.data.length === 0 && (
                    <EmptyState
                        icon={<ArrowLeftRight className="size-6" />}
                        title={activeFilters ? 'No transactions match' : 'No transactions yet'}
                        description={activeFilters ? 'Try a different search or clear the filters.' : 'Payments you send and receive will appear here.'}
                    />
                )}

                {groups.map(([day, rows]) => {
                    const net = rows.reduce((s, t) => s + (t.status === 'completed' ? (t.direction === 'in' ? t.amount_minor : -t.total_minor) : 0), 0);
                    return (
                        <section key={day}>
                            <div className="sticky top-16 z-10 flex items-center justify-between border-b border-white/5 bg-ink-900/80 px-5 py-2 text-xs backdrop-blur sm:px-6">
                                <span className="font-medium text-ink-200">{dayHeading.format(new Date(day))}</span>
                                <span className={cn('tabular-nums', net >= 0 ? 'text-success-400' : 'text-ink-300')}>{money(net, { sign: true })}</span>
                            </div>
                            <div className="p-2">
                                {rows.map((tx) => (
                                    <TxRow key={tx.id} tx={tx} onClick={() => setSelected(tx)} />
                                ))}
                            </div>
                        </section>
                    );
                })}

                <Pagination meta={list.data?.meta} onPage={(p) => set('page', String(p))} />
            </Card>

            <TransactionDrawer tx={selected} onClose={() => setSelected(null)} />
        </div>
    );
}
