import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Building2, LockKeyhole, Users } from 'lucide-react';
import { api, type Paginated } from '@/lib/api';
import { formatDate, money, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { PersonCell, SearchInput, Toolbar } from '@/components/admin/common';
import type { AdminCustomer } from '@/components/admin/types';

type StatusFilter = '' | 'active' | 'suspended';

export default function Customers() {
    const navigate = useNavigate();
    const [status, setStatus] = useState<StatusFilter>('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);

    const list = useQuery({
        queryKey: ['admin', 'customers', status, q, page],
        queryFn: async () => (await api.get<Paginated<AdminCustomer>>('/admin/customers', { params: { status: status || undefined, q: q || undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const columns: Column<AdminCustomer>[] = [
        { key: 'customer', header: 'Customer', cell: (c) => <PersonCell name={c.display_name} email={c.email} /> },
        {
            key: 'type',
            header: 'Type',
            cell: (c) =>
                c.type === 'business' ? (
                    <Badge tone="brand">
                        <Building2 className="size-3" /> Business
                    </Badge>
                ) : (
                    <Badge>Personal</Badge>
                ),
        },
        {
            key: 'balance',
            header: 'Total balance',
            align: 'right',
            cell: (c) => <span className="font-medium text-white tabular-nums">{money((c.accounts ?? []).reduce((s, a) => s + a.balance_minor, 0))}</span>,
        },
        { key: 'products', header: 'Accounts · cards', align: 'center', cell: (c) => <span className="text-ink-200 tabular-nums">{c.accounts_count ?? 0} · {c.cards_count ?? 0}</span> },
        { key: 'login', header: 'Last sign-in', cell: (c) => <span className="text-ink-300">{c.last_login_at ? timeAgo(c.last_login_at) : 'Never'}</span> },
        { key: 'joined', header: 'Customer since', cell: (c) => <span className="text-ink-300">{formatDate(c.created_at, false)}</span> },
        {
            key: 'status',
            header: 'Status',
            align: 'right',
            cell: (c) => (
                <span className="inline-flex items-center gap-2">
                    {c.pin_locked_until && (
                        <span title="PIN locked" className="text-warning-400">
                            <LockKeyhole className="size-4" />
                        </span>
                    )}
                    <StatusBadge status={c.status} />
                </span>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader eyebrow="Banking" title="Customers" description="Everyone with an approved application. Open a customer to manage accounts, cards, sessions and status." />

            <Card>
                <Toolbar>
                    <Tabs
                        value={status}
                        onChange={(v) => {
                            setStatus(v);
                            setPage(1);
                        }}
                        items={[
                            { value: '', label: 'All' },
                            { value: 'active', label: 'Active' },
                            { value: 'suspended', label: 'Suspended' },
                        ]}
                    />
                    <SearchInput
                        className="sm:ml-auto"
                        value={q}
                        onChange={(v) => {
                            setQ(v);
                            setPage(1);
                        }}
                        placeholder="Name, email, company or IBAN"
                    />
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={list.data?.data}
                    loading={list.isLoading}
                    rowKey={(c) => c.id}
                    onRowClick={(c) => navigate(`/admin/customers/${c.id}`)}
                    empty={<EmptyState icon={<Users className="size-6" />} title="No customers found" description="Approve a registration to create the first customer." />}
                />
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>
        </div>
    );
}
