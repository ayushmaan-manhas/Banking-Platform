import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Banknote, Landmark, Lock, LockOpen, Wallet, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api, type Paginated } from '@/lib/api';
import type { Account } from '@/lib/types';
import { cn, formatIban, money } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { CopyButton } from '@/components/app/CopyButton';
import { FilterSelect, SearchInput, Toolbar, useAdminRefresh } from '@/components/admin/common';
import { DepositDialog } from '@/components/admin/DepositDialog';

type Kind = 'customer' | 'system' | '';
type Pending = { account: Account; action: 'freeze' | 'unfreeze' | 'close' } | null;

const COPY = {
    freeze: { title: 'Freeze account', description: 'Outgoing payments and card spending stop until you unfreeze it. Incoming money is still credited.', confirm: 'Freeze', tone: 'danger' as const, done: 'Account frozen' },
    unfreeze: { title: 'Unfreeze account', description: 'The customer can use the account again.', confirm: 'Unfreeze', tone: 'success' as const, done: 'Account unfrozen' },
    close: { title: 'Close account', description: 'Only possible with a zero balance and nothing on hold. Closing is final; the IBAN is never reissued.', confirm: 'Close account', tone: 'danger' as const, done: 'Account closed' },
};

export default function Accounts() {
    const refresh = useAdminRefresh();
    const [kind, setKind] = useState<Kind>('customer');
    const [status, setStatus] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [pending, setPending] = useState<Pending>(null);
    const [deposit, setDeposit] = useState<Account | null>(null);

    const list = useQuery({
        queryKey: ['admin', 'accounts', kind, status, q, page],
        queryFn: async () => (await api.get<Paginated<Account>>('/admin/accounts', { params: { kind: kind || undefined, status: status || undefined, q: q || undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const run = async (reason: string) => {
        if (!pending) return;
        await api.post(`/admin/accounts/${pending.account.id}/${pending.action}`, reason ? { reason } : {});
        toast.success(COPY[pending.action].done, { description: pending.account.name });
        await refresh();
    };

    const columns: Column<Account>[] = [
        {
            key: 'account',
            header: 'Account',
            cell: (a) => (
                <div className="flex items-center gap-3">
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', a.kind === 'system' ? 'bg-aqua-400/12 text-aqua-300' : 'bg-white/[0.05] text-ink-200')}>
                        {a.kind === 'system' ? <Landmark className="size-4" /> : <Wallet className="size-4" />}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate font-medium text-white">{a.name}</div>
                        <div className="flex items-center gap-1 font-mono text-[11px] text-ink-400">
                            {a.kind === 'system' ? a.system_code : formatIban(a.iban)}
                            {a.iban && <CopyButton value={a.iban} label="IBAN copied" className="size-6" />}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'owner',
            header: 'Owner',
            cell: (a) =>
                a.user ? (
                    <Link to={`/admin/customers/${a.user.id}`} className="text-ink-100 hover:text-brand-200 hover:underline">
                        {a.user.name}
                    </Link>
                ) : (
                    <span className="text-ink-400">BankTech (system)</span>
                ),
        },
        { key: 'status', header: 'Status', cell: (a) => <StatusBadge status={a.status} /> },
        { key: 'balance', header: 'Balance', align: 'right', cell: (a) => <span className="font-medium text-white tabular-nums">{money(a.balance_minor)}</span> },
        { key: 'held', header: 'On hold', align: 'right', cell: (a) => <span className={cn('tabular-nums', a.held_minor ? 'text-warning-400' : 'text-ink-500')}>{money(a.held_minor)}</span> },
        {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            align: 'right',
            cell: (a) =>
                a.kind === 'system' || a.status === 'closed' ? null : (
                    <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={<Banknote className="size-4" />} onClick={() => setDeposit(a)} aria-label={`Deposit into ${a.name}`}>
                            <span className="hidden xl:inline">Deposit</span>
                        </Button>
                        {a.status === 'active' ? (
                            <Button size="sm" variant="ghost" icon={<Lock className="size-4" />} onClick={() => setPending({ account: a, action: 'freeze' })} aria-label={`Freeze ${a.name}`}>
                                <span className="hidden xl:inline">Freeze</span>
                            </Button>
                        ) : (
                            <Button size="sm" variant="ghost" icon={<LockOpen className="size-4" />} onClick={() => setPending({ account: a, action: 'unfreeze' })} aria-label={`Unfreeze ${a.name}`}>
                                <span className="hidden xl:inline">Unfreeze</span>
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="ghost"
                            className="text-danger-400 hover:text-danger-400"
                            icon={<XCircle className="size-4" />}
                            onClick={() => setPending({ account: a, action: 'close' })}
                            disabled={a.balance_minor !== 0 || a.held_minor !== 0}
                            title={a.balance_minor !== 0 || a.held_minor !== 0 ? 'Balance must be zero to close' : undefined}
                            aria-label={`Close ${a.name}`}
                        >
                            <span className="hidden xl:inline">Close</span>
                        </Button>
                    </div>
                ),
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader eyebrow="Banking" title="Accounts" description="Customer accounts and the bank's own system accounts. Every balance here is the sum of its ledger entries." />

            <Card>
                <Toolbar>
                    <Tabs
                        value={kind}
                        onChange={(v) => {
                            setKind(v);
                            setPage(1);
                        }}
                        items={[
                            { value: 'customer', label: 'Customer' },
                            { value: 'system', label: 'System' },
                            { value: '', label: 'All' },
                        ]}
                    />
                    <FilterSelect
                        label="Status"
                        value={status}
                        onChange={(v) => {
                            setStatus(v);
                            setPage(1);
                        }}
                        options={[
                            { value: '', label: 'Any status' },
                            { value: 'active', label: 'Active' },
                            { value: 'frozen', label: 'Frozen' },
                            { value: 'closed', label: 'Closed' },
                        ]}
                    />
                    <SearchInput
                        className="sm:ml-auto"
                        value={q}
                        onChange={(v) => {
                            setQ(v);
                            setPage(1);
                        }}
                        placeholder="IBAN or account name"
                    />
                </Toolbar>
                <DataTable columns={columns} rows={list.data?.data} loading={list.isLoading} rowKey={(a) => a.id} empty={<EmptyState icon={<Wallet className="size-6" />} title="No accounts match" />} />
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>

            {pending && (
                <ConfirmDialog
                    open
                    title={COPY[pending.action].title}
                    description={COPY[pending.action].description}
                    confirmLabel={COPY[pending.action].confirm}
                    tone={COPY[pending.action].tone}
                    reason={pending.action === 'freeze' ? { label: 'Reason (audit log)', required: false, placeholder: 'e.g. Customer reported a stolen phone' } : undefined}
                    onConfirm={run}
                    onClose={() => setPending(null)}
                >
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                        <div className="font-medium text-white">{pending.account.name}</div>
                        <div className="font-mono text-xs text-ink-400">{formatIban(pending.account.iban)}</div>
                        <div className="mt-1 text-xs text-ink-300">Balance {money(pending.account.balance_minor)}</div>
                    </div>
                </ConfirmDialog>
            )}

            <DepositDialog account={deposit ? { id: deposit.id, name: deposit.name, iban: deposit.iban, owner: deposit.user?.name } : null} onClose={() => setDeposit(null)} />
        </div>
    );
}
