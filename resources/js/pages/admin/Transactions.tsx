import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, FileText, X } from 'lucide-react';
import { api, type Paginated } from '@/lib/api';
import type { Transaction } from '@/lib/types';
import { cn, formatDate, money, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { FilterSelect, PAYMENT_TYPES, SearchInput, Toolbar } from '@/components/admin/common';
import { TransactionDrawer } from '@/components/admin/TransactionDrawer';

type StatusTab = 'pending' | 'completed' | 'rejected' | 'cancelled' | 'reversed' | '';

export default function Transactions() {
    // Filters live in the URL so dashboard links (?status=pending, ?user_id=...) and reloads work.
    const [params, setParams] = useSearchParams();
    const [openTx, setOpenTx] = useState<string | null>(null);

    const status = (params.get('status') ?? 'pending') as StatusTab;
    const type = params.get('type') ?? '';
    const direction = params.get('direction') ?? '';
    const q = params.get('q') ?? '';
    const from = params.get('from') ?? '';
    const to = params.get('to') ?? '';
    const userId = params.get('user_id') ?? '';
    const page = Number(params.get('page') ?? 1);

    const update = (patch: Record<string, string>) => {
        const next = new URLSearchParams(params);
        Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        if (!('page' in patch)) next.delete('page');
        if ('status' in patch && !patch.status) next.set('status', '');
        setParams(next, { replace: true });
    };

    const list = useQuery({
        queryKey: ['admin', 'transactions', status, type, direction, q, from, to, userId, page],
        queryFn: async () =>
            (
                await api.get<Paginated<Transaction>>('/admin/transactions', {
                    params: { status: status || undefined, type: type || undefined, direction: direction || undefined, q: q || undefined, from: from || undefined, to: to || undefined, user_id: userId || undefined, page },
                })
            ).data,
        placeholderData: keepPreviousData,
    });

    const columns: Column<Transaction>[] = [
        {
            key: 'tx',
            header: 'Transaction',
            cell: (t) => (
                <div className="flex items-center gap-3">
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', t.direction === 'in' ? 'bg-success-500/12 text-success-400' : 'bg-brand-500/15 text-brand-200')}>
                        {t.direction === 'in' ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </span>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-white">
                            {t.reference}
                            {t.has_document && <FileText className="size-3 text-aqua-300" aria-label="Has supporting document" />}
                        </div>
                        <div className="text-xs text-ink-400" title={formatDate(t.created_at)}>
                            {timeAgo(t.created_at)}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'customer',
            header: 'Customer',
            cell: (t) => (
                <div className="min-w-0">
                    <div className="truncate text-ink-100">{t.user?.name ?? '—'}</div>
                    <div className="truncate text-xs text-ink-400">{t.account?.name}</div>
                </div>
            ),
        },
        {
            key: 'counterparty',
            header: 'Counterparty',
            cell: (t) => (
                <div className="min-w-0">
                    <div className="truncate text-ink-100">{t.counterparty.name ?? '—'}</div>
                    <div className="truncate text-xs text-ink-400">{t.counterparty.country ?? ''}</div>
                </div>
            ),
        },
        {
            key: 'type',
            header: 'Type',
            cell: (t) => (
                <Badge tone={t.type === 'swift' ? 'info' : t.type === 'deposit' ? 'success' : 'neutral'}>
                    {t.type_label}
                </Badge>
            ),
        },
        { key: 'status', header: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
        {
            key: 'amount',
            header: 'Amount',
            align: 'right',
            cell: (t) => (
                <div>
                    <div className={cn('font-semibold tabular-nums', t.direction === 'in' ? 'text-success-400' : 'text-white')}>{money(t.direction === 'in' ? t.amount_minor : -t.amount_minor, { sign: true })}</div>
                    {t.fee_minor > 0 && <div className="text-[11px] text-ink-400 tabular-nums">+ {money(t.fee_minor)} fee</div>}
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Operations"
                title="Transactions"
                description="Every payment leg in the bank. Pending ones are held on the customer's account until you approve, reject or cancel them; completed ones can be reversed."
            />

            <Card>
                <div className="overflow-x-auto border-b border-white/5 px-5 py-3 sm:px-6">
                    <Tabs
                        value={status}
                        onChange={(v) => update({ status: v })}
                        items={[
                            { value: 'pending', label: 'Pending', count: status === 'pending' ? list.data?.meta.total : undefined },
                            { value: 'completed', label: 'Completed' },
                            { value: 'rejected', label: 'Rejected' },
                            { value: 'cancelled', label: 'Cancelled' },
                            { value: 'reversed', label: 'Reversed' },
                            { value: '', label: 'All' },
                        ]}
                    />
                </div>
                <Toolbar>
                    <FilterSelect label="Payment type" value={type} onChange={(v) => update({ type: v })} options={PAYMENT_TYPES} />
                    <FilterSelect
                        label="Direction"
                        value={direction}
                        onChange={(v) => update({ direction: v })}
                        options={[
                            { value: '', label: 'In & out' },
                            { value: 'out', label: 'Outgoing' },
                            { value: 'in', label: 'Incoming' },
                        ]}
                    />
                    <label className="flex items-center gap-1.5 text-xs text-ink-400">
                        From
                        <input type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-brand-400/70" />
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-ink-400">
                        To
                        <input type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-brand-400/70" />
                    </label>
                    {userId && (
                        <button onClick={() => update({ user_id: '' })} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-500/15 px-3 text-xs text-brand-100 ring-1 ring-brand-400/25 hover:bg-brand-500/25">
                            One customer <X className="size-3" />
                        </button>
                    )}
                    <SearchInput className="lg:ml-auto" value={q} onChange={(v) => update({ q: v })} placeholder="Reference, name, IBAN, E2E id" />
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={list.data?.data}
                    loading={list.isLoading}
                    rowKey={(t) => t.id}
                    onRowClick={(t) => setOpenTx(t.id)}
                    empty={
                        <EmptyState
                            icon={<ArrowLeftRight className="size-6" />}
                            title={status === 'pending' ? 'Review queue is empty' : 'No transactions match'}
                            description={status === 'pending' ? 'Payments above the auto-approval limits land here.' : 'Try widening the filters.'}
                        />
                    }
                />
                <Pagination meta={list.data?.meta} onPage={(p) => update({ page: String(p) })} />
            </Card>

            <TransactionDrawer id={openTx} onClose={() => setOpenTx(null)} />
        </div>
    );
}
