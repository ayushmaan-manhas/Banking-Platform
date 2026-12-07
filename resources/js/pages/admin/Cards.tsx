import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Ban, CheckCircle2, CreditCard, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api, type Paginated } from '@/lib/api';
import type { Card as BankCard, CardStatus } from '@/lib/types';
import { formatDate, formatIban, money, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { BankCardFace, DESIGN_TONE } from '@/components/marketing/BankCard';
import { FilterSelect, MiniCard, SearchInput, Toolbar, useAdminRefresh } from '@/components/admin/common';

type Action = { card: BankCard; kind: 'approve' | 'reject' | 'block' } | null;
const BLOCKABLE: CardStatus[] = ['active', 'frozen', 'shipped'];

export default function Cards() {
    const refresh = useAdminRefresh();
    const [status, setStatus] = useState<CardStatus | ''>('requested');
    const [type, setType] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [action, setAction] = useState<Action>(null);

    const list = useQuery({
        queryKey: ['admin', 'cards', status, type, q, page],
        queryFn: async () => (await api.get<Paginated<BankCard>>('/admin/cards', { params: { status: status || undefined, type: type || undefined, q: q || undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const run = async (reason: string) => {
        if (!action) return;
        const { card, kind } = action;
        await api.post(`/admin/cards/${card.id}/${kind}`, kind === 'approve' ? {} : { reason });
        toast.success(
            kind === 'approve' ? (card.type === 'virtual' ? 'Virtual card issued and active' : 'Physical card issued and shipped') : kind === 'reject' ? 'Card request rejected' : 'Card blocked permanently',
            { description: card.cardholder_name },
        );
        await refresh();
    };

    const columns: Column<BankCard>[] = [
        {
            key: 'card',
            header: 'Card',
            cell: (c) => (
                <div className="flex items-center gap-3">
                    <MiniCard design={c.design} last4={c.last4} muted={['blocked', 'rejected', 'cancelled'].includes(c.status)} />
                    <div className="min-w-0">
                        <div className="font-mono text-xs text-white">{c.masked_pan ?? 'Not issued yet'}</div>
                        <div className="text-xs text-ink-400 capitalize">
                            {c.type} · {c.network} {c.expiry ? `· exp ${c.expiry}` : ''}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'holder',
            header: 'Customer',
            cell: (c) => (
                <div className="min-w-0">
                    {c.user ? (
                        <Link to={`/admin/customers/${c.user.id}`} className="block truncate text-ink-100 hover:text-brand-200 hover:underline">
                            {c.user.name}
                        </Link>
                    ) : (
                        <span className="text-ink-100">{c.cardholder_name}</span>
                    )}
                    <div className="truncate font-mono text-[11px] text-ink-400">{c.account ? formatIban(c.account.iban) : ''}</div>
                </div>
            ),
        },
        {
            key: 'requested',
            header: 'Requested',
            cell: (c) => (
                <span className="text-ink-300" title={formatDate(c.requested_at)}>
                    {timeAgo(c.requested_at)}
                </span>
            ),
        },
        { key: 'limit', header: 'Daily limit', align: 'right', cell: (c) => <span className="text-ink-200 tabular-nums">{money(c.daily_limit_minor)}</span> },
        {
            key: 'status',
            header: 'Status',
            cell: (c) => (
                <div className="space-y-1">
                    <StatusBadge status={c.status} />
                    {c.decision_reason && <div className="max-w-48 truncate text-[11px] text-ink-400" title={c.decision_reason}>{c.decision_reason}</div>}
                </div>
            ),
        },
        {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            align: 'right',
            cell: (c) => (
                <div className="flex justify-end gap-1.5">
                    {c.status === 'requested' && (
                        <>
                            <Button size="sm" variant="ghost" icon={<XCircle className="size-4" />} onClick={() => setAction({ card: c, kind: 'reject' })}>
                                Reject
                            </Button>
                            <Button size="sm" variant="success" icon={<CheckCircle2 className="size-4" />} onClick={() => setAction({ card: c, kind: 'approve' })}>
                                Issue
                            </Button>
                        </>
                    )}
                    {BLOCKABLE.includes(c.status) && (
                        <Button size="sm" variant="ghost" className="text-danger-400 hover:text-danger-400" icon={<Ban className="size-4" />} onClick={() => setAction({ card: c, kind: 'block' })}>
                            Block
                        </Button>
                    )}
                </div>
            ),
        },
    ];

    const copy = action
        ? {
              approve: {
                  title: `Issue ${action.card.type} card`,
                  description:
                      action.card.type === 'virtual'
                          ? 'Generates a Luhn-valid card number (stored encrypted, de-duplicated by a blind index) and activates the card immediately.'
                          : 'Generates the card number and marks the card as shipped. The customer activates it with the last 4 digits.',
                  confirm: 'Issue card',
                  tone: 'success' as const,
              },
              reject: { title: 'Reject card request', description: 'The customer is notified with your reason.', confirm: 'Reject', tone: 'danger' as const },
              block: { title: 'Block card permanently', description: 'Blocking is final (lost, stolen or fraud). The customer can request a new card.', confirm: 'Block card', tone: 'danger' as const },
          }[action.kind]
        : null;

    return (
        <div className="space-y-6">
            <PageHeader eyebrow="Review queue" title="Cards" description="Issue requested cards, reject requests, or block cards that are lost, stolen or misused." />

            <Card>
                <div className="overflow-x-auto border-b border-white/5 px-5 py-3 sm:px-6">
                    <Tabs
                        value={status}
                        onChange={(v) => {
                            setStatus(v);
                            setPage(1);
                        }}
                        items={[
                            { value: 'requested', label: 'Requested', count: status === 'requested' ? list.data?.meta.total : undefined },
                            { value: 'active', label: 'Active' },
                            { value: 'shipped', label: 'Shipped' },
                            { value: 'frozen', label: 'Frozen' },
                            { value: 'blocked', label: 'Blocked' },
                            { value: '', label: 'All' },
                        ]}
                    />
                </div>
                <Toolbar>
                    <FilterSelect
                        label="Card type"
                        value={type}
                        onChange={(v) => {
                            setType(v);
                            setPage(1);
                        }}
                        options={[
                            { value: '', label: 'Virtual & physical' },
                            { value: 'virtual', label: 'Virtual' },
                            { value: 'physical', label: 'Physical' },
                        ]}
                    />
                    <SearchInput
                        className="sm:ml-auto"
                        value={q}
                        onChange={(v) => {
                            setQ(v);
                            setPage(1);
                        }}
                        placeholder="Cardholder or last 4 digits"
                    />
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={list.data?.data}
                    loading={list.isLoading}
                    rowKey={(c) => c.id}
                    empty={<EmptyState icon={<CreditCard className="size-6" />} title={status === 'requested' ? 'No card requests waiting' : 'No cards match'} />}
                />
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>

            {action && copy && (
                <ConfirmDialog
                    open
                    title={copy.title}
                    description={copy.description}
                    confirmLabel={copy.confirm}
                    tone={copy.tone}
                    reason={action.kind === 'approve' ? undefined : { label: 'Reason (sent to the customer)', required: true, placeholder: action.kind === 'block' ? 'e.g. Reported stolen' : 'e.g. Limit of open cards reached' }}
                    onConfirm={run}
                    onClose={() => setAction(null)}
                >
                    <div className="mx-auto w-56">
                        <BankCardFace
                            size="sm"
                            tone={DESIGN_TONE[action.card.design] ?? 'violet'}
                            holder={action.card.cardholder_name}
                            last4={action.card.last4 ?? '••••'}
                            expiry={action.card.expiry ?? '••/••'}
                            label={action.card.type}
                        />
                    </div>
                    <div className="flex justify-center">
                        <Badge>{action.card.account?.name ?? 'Linked account'}</Badge>
                    </div>
                </ConfirmDialog>
            )}
        </div>
    );
}
