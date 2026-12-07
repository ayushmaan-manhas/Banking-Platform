import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { LifeBuoy, MessageSquare } from 'lucide-react';
import { api, type Paginated } from '@/lib/api';
import type { Ticket } from '@/lib/types';
import { formatDate, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { StatusBadge } from '@/components/ui/Badge';
import { FilterSelect, SearchInput, Toolbar } from '@/components/admin/common';
import { PriorityBadge } from '@/components/admin/PriorityBadge';

type Status = 'open' | 'answered' | 'closed' | 'all';

export default function Tickets() {
    const navigate = useNavigate();
    const [status, setStatus] = useState<Status>('open');
    const [priority, setPriority] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);

    const list = useQuery({
        queryKey: ['admin', 'tickets', status, priority, q, page],
        queryFn: async () => (await api.get<Paginated<Ticket>>('/admin/tickets', { params: { status, priority: priority || undefined, q: q || undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const columns: Column<Ticket>[] = [
        {
            key: 'ticket',
            header: 'Ticket',
            cell: (t) => (
                <div className="min-w-0 max-w-md">
                    <div className="truncate font-medium text-white">{t.subject}</div>
                    <div className="text-xs text-ink-400">
                        <span className="font-mono">{t.reference}</span> · {t.category_label}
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
                    <div className="truncate text-xs text-ink-400">{t.user?.email}</div>
                </div>
            ),
        },
        { key: 'priority', header: 'Priority', cell: (t) => <PriorityBadge priority={t.priority} /> },
        {
            key: 'messages',
            header: <MessageSquare className="size-3.5" aria-label="Messages" />,
            align: 'center',
            cell: (t) => <span className="text-ink-200 tabular-nums">{t.messages_count ?? '—'}</span>,
        },
        {
            key: 'last',
            header: 'Last reply',
            cell: (t) => (
                <div className="text-xs">
                    <div className="text-ink-200" title={formatDate(t.last_reply_at)}>
                        {timeAgo(t.last_reply_at ?? t.created_at)}
                    </div>
                    <div className={t.last_reply_by === 'customer' ? 'text-warning-400' : 'text-ink-400'}>{t.last_reply_by === 'staff' ? 'by BankTech' : 'by customer'}</div>
                </div>
            ),
        },
        { key: 'status', header: 'Status', align: 'right', cell: (t) => <StatusBadge status={t.status} /> },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Engagement"
                title="Support tickets"
                description="Customer questions and issues. Sorted by priority, then the longest-waiting first. Your reply notifies the customer by email and in their bell."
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
                            { value: 'open', label: 'Open', count: status === 'open' ? list.data?.meta.total : undefined },
                            { value: 'answered', label: 'Answered' },
                            { value: 'closed', label: 'Closed' },
                            { value: 'all', label: 'All' },
                        ]}
                    />
                    <FilterSelect
                        label="Priority"
                        value={priority}
                        onChange={(v) => {
                            setPriority(v);
                            setPage(1);
                        }}
                        options={[
                            { value: '', label: 'Any priority' },
                            { value: 'urgent', label: 'Urgent' },
                            { value: 'high', label: 'High' },
                            { value: 'normal', label: 'Normal' },
                            { value: 'low', label: 'Low' },
                        ]}
                    />
                    <SearchInput
                        className="sm:ml-auto"
                        value={q}
                        onChange={(v) => {
                            setQ(v);
                            setPage(1);
                        }}
                        placeholder="Reference or subject"
                    />
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={list.data?.data}
                    loading={list.isLoading}
                    rowKey={(t) => t.id}
                    onRowClick={(t) => navigate(`/admin/tickets/${t.id}`)}
                    empty={<EmptyState icon={<LifeBuoy className="size-6" />} title={status === 'open' ? 'No open tickets' : 'No tickets match'} description="Tickets raised by customers from their Support page show up here." />}
                />
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>
        </div>
    );
}
