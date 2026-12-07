import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Building2, CheckCircle2, Globe2, Landmark, UserRound, Users, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api, type Paginated } from '@/lib/api';
import type { Payee } from '@/lib/types';
import { formatDate, formatIban, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { DetailList, SearchInput, Toolbar, useAdminRefresh } from '@/components/admin/common';

type Status = 'pending' | 'active' | 'rejected' | 'all';

function Scheme({ payee }: { payee: Payee }) {
    if (payee.is_internal)
        return (
            <Badge tone="brand">
                <Landmark className="size-3" /> BankTech
            </Badge>
        );
    if (payee.is_sepa) return <Badge tone="info">SEPA</Badge>;
    return (
        <Badge tone="warning">
            <Globe2 className="size-3" /> SWIFT
        </Badge>
    );
}

export default function Payees() {
    const refresh = useAdminRefresh();
    const [status, setStatus] = useState<Status>('pending');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [action, setAction] = useState<{ payee: Payee; kind: 'approve' | 'reject' } | null>(null);

    const list = useQuery({
        queryKey: ['admin', 'payees', status, q, page],
        queryFn: async () => (await api.get<Paginated<Payee>>('/admin/payees', { params: { status, q: q || undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const run = async (reason: string) => {
        if (!action) return;
        await api.post(`/admin/payees/${action.payee.id}/${action.kind}`, action.kind === 'reject' ? { reason } : {});
        toast.success(action.kind === 'approve' ? 'Payee approved: the customer can pay them now' : 'Payee rejected', { description: action.payee.name });
        await refresh();
    };

    const columns: Column<Payee>[] = [
        {
            key: 'payee',
            header: 'Payee',
            cell: (p) => (
                <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-ink-200">
                        {p.type === 'business' ? <Building2 className="size-4" /> : <UserRound className="size-4" />}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate font-medium text-white">{p.name}</div>
                        <div className="truncate text-xs text-ink-400">{p.nickname ? `“${p.nickname}”` : p.email ?? p.type}</div>
                    </div>
                </div>
            ),
        },
        {
            key: 'owner',
            header: 'Customer',
            cell: (p) =>
                p.user ? (
                    <Link to={`/admin/customers/${p.user.id}`} className="text-ink-100 hover:text-brand-200 hover:underline">
                        {p.user.name}
                    </Link>
                ) : (
                    '—'
                ),
        },
        {
            key: 'bank',
            header: 'Bank details',
            cell: (p) => (
                <div className="min-w-0">
                    <div className="font-mono text-xs text-ink-100">{p.iban ? formatIban(p.iban) : p.account_number}</div>
                    <div className="text-[11px] text-ink-400">
                        {p.bic ?? 'No BIC'} · {p.country_name}
                    </div>
                </div>
            ),
        },
        { key: 'scheme', header: 'Route', cell: (p) => <Scheme payee={p} /> },
        {
            key: 'added',
            header: 'Added',
            cell: (p) => (
                <span className="text-ink-300" title={formatDate(p.created_at)}>
                    {timeAgo(p.created_at)}
                </span>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            cell: (p) => (
                <div className="space-y-1">
                    <StatusBadge status={p.status} />
                    {p.rejection_reason && <div className="max-w-48 truncate text-[11px] text-ink-400" title={p.rejection_reason}>{p.rejection_reason}</div>}
                </div>
            ),
        },
        {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            align: 'right',
            cell: (p) =>
                p.status === 'pending' ? (
                    <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" icon={<XCircle className="size-4" />} onClick={() => setAction({ payee: p, kind: 'reject' })}>
                            Reject
                        </Button>
                        <Button size="sm" variant="success" icon={<CheckCircle2 className="size-4" />} onClick={() => setAction({ payee: p, kind: 'approve' })}>
                            Approve
                        </Button>
                    </div>
                ) : null,
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Review queue"
                title="Payees"
                description="New beneficiaries are checked before money can go to them (unless auto-approval is switched on in Fees & limits). A classic defence against account-takeover fraud."
            />

            <Card>
                <Toolbar>
                    <Tabs
                        value={status}
                        onChange={(v) => {
                            setStatus(v);
                            setPage(1);
                        }}
                        items={[
                            { value: 'pending', label: 'Pending', count: status === 'pending' ? list.data?.meta.total : undefined },
                            { value: 'active', label: 'Approved' },
                            { value: 'rejected', label: 'Rejected' },
                            { value: 'all', label: 'All' },
                        ]}
                    />
                    <SearchInput
                        className="sm:ml-auto"
                        value={q}
                        onChange={(v) => {
                            setQ(v);
                            setPage(1);
                        }}
                        placeholder="Payee name or IBAN"
                    />
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={list.data?.data}
                    loading={list.isLoading}
                    rowKey={(p) => p.id}
                    empty={<EmptyState icon={<Users className="size-6" />} title={status === 'pending' ? 'No payees waiting for review' : 'No payees match'} />}
                />
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>

            {action && (
                <ConfirmDialog
                    open
                    title={action.kind === 'approve' ? 'Approve payee' : 'Reject payee'}
                    description={action.kind === 'approve' ? 'The customer can send money to this beneficiary straight away.' : 'The customer is told why and can add the payee again with corrected details.'}
                    confirmLabel={action.kind === 'approve' ? 'Approve' : 'Reject'}
                    tone={action.kind === 'approve' ? 'success' : 'danger'}
                    reason={action.kind === 'reject' ? { label: 'Reason (shown to the customer)', required: true, placeholder: 'e.g. Name does not match the account holder' } : undefined}
                    onConfirm={run}
                    onClose={() => setAction(null)}
                >
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <DetailList
                            items={[
                                ['Payee', action.payee.name],
                                ['Customer', action.payee.user?.name],
                                [action.payee.iban ? 'IBAN' : 'Account number', <span className="font-mono text-xs">{action.payee.iban ? formatIban(action.payee.iban) : action.payee.account_number}</span>],
                                ['Route', <Scheme payee={action.payee} />],
                            ]}
                        />
                    </div>
                </ConfirmDialog>
            )}
        </div>
    );
}
