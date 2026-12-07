import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileClock, Filter, ShieldAlert, X } from 'lucide-react';
import { api, type PageMeta } from '@/lib/api';
import { cn, formatDate, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { DetailList, FilterSelect, Section, Toolbar } from '@/components/admin/common';
import type { AuditEntry } from '@/components/admin/types';

const AREAS = [
    { value: '', label: 'All actions' },
    { value: 'auth.', label: 'Sign-in & sign-out' },
    { value: 'security.', label: 'Security events' },
    { value: 'transaction.', label: 'Transactions' },
    { value: 'registration.', label: 'Registrations' },
    { value: 'customer.', label: 'Customers' },
    { value: 'account.', label: 'Accounts' },
    { value: 'card.', label: 'Cards' },
    { value: 'payee.', label: 'Payees' },
    { value: 'fees.', label: 'Fees' },
    { value: 'settings.', label: 'Settings' },
    { value: 'ticket.', label: 'Support tickets' },
    { value: 'announcement.', label: 'Announcements' },
    { value: 'profile.', label: 'Profile changes' },
];

/** Colour by consequence so a reviewer's eye lands on the risky rows first. */
function tone(action: string) {
    if (/(reuse|locked|failed|blocked|suspended|reversed|rejected|declined)/.test(action)) return 'danger' as const;
    if (/^security\.|revealed|document_viewed|revoked/.test(action)) return 'warning' as const;
    if (/(approved|issued|opened|activated|completed|deposit)/.test(action)) return 'success' as const;
    if (/^(fees|settings|announcement)\./.test(action)) return 'brand' as const;
    return 'neutral' as const;
}

type Filters = { action: string; actor?: { id: string; name: string }; subject?: { id: string; type: string | null } };

export default function AuditLog() {
    const [filters, setFilters] = useState<Filters>({ action: '' });
    const [page, setPage] = useState(1);
    const [open, setOpen] = useState<AuditEntry | null>(null);

    const set = (patch: Partial<Filters>) => {
        setFilters((f) => ({ ...f, ...patch }));
        setPage(1);
    };

    const log = useQuery({
        queryKey: ['admin', 'audit', filters.action, filters.actor?.id, filters.subject?.id, page],
        queryFn: async () =>
            (
                await api.get<{ data: AuditEntry[]; meta: PageMeta }>('/admin/audit-logs', {
                    params: { action: filters.action || undefined, actor_id: filters.actor?.id, subject_id: filters.subject?.id, page },
                })
            ).data,
        placeholderData: keepPreviousData,
    });

    const columns: Column<AuditEntry>[] = [
        {
            key: 'when',
            header: 'When',
            cell: (e) => (
                <div className="text-xs whitespace-nowrap">
                    <div className="text-ink-100">{formatDate(e.created_at)}</div>
                    <div className="text-ink-500">{timeAgo(e.created_at)}</div>
                </div>
            ),
        },
        {
            key: 'action',
            header: 'Action',
            cell: (e) => (
                <Badge tone={tone(e.action)} className="font-mono">
                    {e.action}
                </Badge>
            ),
        },
        {
            key: 'actor',
            header: 'Actor',
            cell: (e) =>
                e.actor ? (
                    <button
                        onClick={(ev) => {
                            ev.stopPropagation();
                            set({ actor: { id: e.actor!.id, name: e.actor!.name } });
                        }}
                        className="group text-left"
                        title="Show only this actor"
                    >
                        <span className="block text-ink-100 group-hover:text-brand-200 group-hover:underline">{e.actor.name}</span>
                        <span className="block text-[11px] text-ink-500 capitalize">{e.actor.role}</span>
                    </button>
                ) : (
                    <span className="text-ink-400">System / guest</span>
                ),
        },
        {
            key: 'subject',
            header: 'Subject',
            cell: (e) =>
                e.subject_id ? (
                    <button
                        onClick={(ev) => {
                            ev.stopPropagation();
                            set({ subject: { id: e.subject_id!, type: e.subject_type } });
                        }}
                        className="group text-left"
                        title="Show the full history of this record"
                    >
                        <span className="block text-ink-200">{e.subject_type}</span>
                        <span className="block max-w-40 truncate font-mono text-[11px] text-ink-500 group-hover:text-brand-200">{e.subject_id}</span>
                    </button>
                ) : (
                    <span className="text-ink-500">—</span>
                ),
        },
        { key: 'ip', header: 'IP', cell: (e) => <span className="font-mono text-xs text-ink-400">{e.ip_address ?? '—'}</span> },
        {
            key: 'meta',
            header: 'Details',
            cell: (e) => <span className="block max-w-64 truncate font-mono text-[11px] text-ink-400">{e.meta ? JSON.stringify(e.meta) : '—'}</span>,
        },
    ];

    const chips = [
        filters.actor && { label: `Actor: ${filters.actor.name}`, clear: () => set({ actor: undefined }) },
        filters.subject && { label: `${filters.subject.type ?? 'Subject'}: ${filters.subject.id.slice(0, 10)}…`, clear: () => set({ subject: undefined }) },
    ].filter(Boolean) as { label: string; clear: () => void }[];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Compliance"
                title="Audit log"
                description="Append-only record of who did what, from where. The application never updates or deletes these rows. Click an actor or a subject to filter by it."
            />

            <Card>
                <Toolbar>
                    <Filter className="size-4 text-ink-400" aria-hidden />
                    <FilterSelect label="Action area" value={filters.action} onChange={(v) => set({ action: v })} options={AREAS} />
                    {chips.map((c) => (
                        <button key={c.label} onClick={c.clear} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-500/15 px-3 text-xs text-brand-100 ring-1 ring-brand-400/25 hover:bg-brand-500/25">
                            {c.label} <X className="size-3" />
                        </button>
                    ))}
                    {log.data && <span className="ml-auto text-xs text-ink-400">{log.data.meta.total.toLocaleString('de-DE')} entries</span>}
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={log.data?.data}
                    loading={log.isLoading}
                    rowKey={(e) => String(e.id)}
                    onRowClick={setOpen}
                    empty={<EmptyState icon={<FileClock className="size-6" />} title="No entries match" description="Try a different action area or clear the filters." />}
                />
                <Pagination meta={log.data?.meta} onPage={setPage} />
            </Card>

            <Modal open={!!open} onClose={() => setOpen(null)} drawer title={open?.action} description={open ? `Entry #${open.id} · ${formatDate(open.created_at)}` : undefined}>
                {open && (
                    <div className="space-y-7">
                        <div className={cn('flex items-center gap-3 rounded-2xl border p-4', tone(open.action) === 'danger' ? 'border-danger-400/25 bg-danger-500/5' : 'border-white/10 bg-white/[0.03]')}>
                            {tone(open.action) === 'danger' ? <ShieldAlert className="size-5 text-danger-400" /> : <FileClock className="size-5 text-ink-300" />}
                            <Badge tone={tone(open.action)} className="font-mono">
                                {open.action}
                            </Badge>
                        </div>
                        <Section title="Context">
                            <DetailList
                                items={[
                                    ['Actor', open.actor ? `${open.actor.name} (${open.actor.role})` : 'System / guest'],
                                    ['IP address', open.ip_address],
                                    ['Subject type', open.subject_type],
                                    ['Subject id', open.subject_id ? <span className="font-mono text-xs">{open.subject_id}</span> : '—'],
                                    ['Recorded', formatDate(open.created_at)],
                                ]}
                            />
                        </Section>
                        <Section title="Metadata">
                            {open.meta ? (
                                <pre className="overflow-x-auto rounded-xl border border-white/10 bg-ink-950/60 p-4 font-mono text-xs leading-relaxed text-aqua-300">{JSON.stringify(open.meta, null, 2)}</pre>
                            ) : (
                                <p className="text-sm text-ink-400">No metadata recorded.</p>
                            )}
                        </Section>
                    </div>
                )}
            </Modal>
        </div>
    );
}
