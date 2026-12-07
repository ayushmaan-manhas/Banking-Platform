import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Building2, CheckCircle2, FileSearch, ShieldCheck, Trash2, UserCheck, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage, openFile, type Paginated } from '@/lib/api';
import { useCountries } from '@/lib/queries';
import type { Registration } from '@/lib/types';
import { formatDate, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Field';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { DetailList, ID_DOCUMENT_LABEL, PersonCell, SearchInput, Section, Toolbar, useAdminRefresh } from '@/components/admin/common';

type Status = 'pending' | 'approved' | 'all';

export default function Registrations() {
    const refresh = useAdminRefresh();
    const countries = useCountries();
    const countryName = useMemo(() => Object.fromEntries((countries.data ?? []).map((c) => [c.code, c.name])), [countries.data]);

    const [status, setStatus] = useState<Status>('pending');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Registration | null>(null);
    const [confirm, setConfirm] = useState<'approve' | 'decline' | null>(null);
    const [issueCard, setIssueCard] = useState(true);

    const list = useQuery({
        queryKey: ['admin', 'registrations', status, q, page],
        queryFn: async () => (await api.get<Paginated<Registration>>('/admin/registrations', { params: { status, q: q || undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const approve = async () => {
        if (!selected) return;
        const res = await api.post<{ message: string }>(`/admin/registrations/${selected.id}/approve`, { issue_virtual_card: issueCard });
        toast.success('Account opened', { description: res.data.message });
        setSelected(null);
        await refresh();
    };

    const decline = async (reason: string) => {
        if (!selected) return;
        const res = await api.delete<{ message: string }>(`/admin/registrations/${selected.id}`, { data: { reason: reason || null } });
        toast.success('Application declined', { description: res.data.message });
        setSelected(null);
        await refresh();
    };

    const columns: Column<Registration>[] = [
        {
            key: 'applicant',
            header: 'Applicant',
            cell: (r) => <PersonCell name={r.type === 'business' ? r.business_name ?? r.name : r.name} email={r.email} />,
        },
        {
            key: 'type',
            header: 'Type',
            cell: (r) =>
                r.type === 'business' ? (
                    <Badge tone="brand">
                        <Building2 className="size-3" /> Business
                    </Badge>
                ) : (
                    <Badge>
                        <UserRound className="size-3" /> Personal
                    </Badge>
                ),
        },
        { key: 'country', header: 'Country', cell: (r) => <span className="text-ink-200">{countryName[r.address.country] ?? r.address.country}</span> },
        { key: 'reference', header: 'Reference', cell: (r) => <span className="font-mono text-xs text-ink-300">{r.reference}</span> },
        { key: 'submitted', header: 'Submitted', cell: (r) => <span className="text-ink-300" title={formatDate(r.created_at)}>{timeAgo(r.created_at)}</span> },
        { key: 'status', header: 'Status', align: 'right', cell: (r) => <StatusBadge status={r.status} /> },
    ];

    return (
        <div className="space-y-6">
            <PageHeader eyebrow="Onboarding" title="Registrations" description="Guests apply; you approve (account + IBAN, optionally a virtual card) or decline, which deletes the application and its ID document." />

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
                            { value: 'approved', label: 'Approved' },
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
                        placeholder="Name, email, company, reference"
                    />
                </Toolbar>
                <DataTable
                    columns={columns}
                    rows={list.data?.data}
                    loading={list.isLoading}
                    rowKey={(r) => r.id}
                    onRowClick={(r) => {
                        setSelected(r);
                        setIssueCard(true);
                    }}
                    empty={<EmptyState icon={<UserCheck className="size-6" />} title={status === 'pending' ? 'No applications waiting' : 'No applications found'} description="New registrations from the public site appear here." />}
                />
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>

            <Modal
                open={!!selected}
                onClose={() => setSelected(null)}
                drawer
                title={selected ? (selected.type === 'business' ? selected.business_name ?? selected.name : selected.name) : ''}
                description={selected ? `${selected.reference} · submitted ${formatDate(selected.created_at)}` : undefined}
                footer={
                    selected?.status === 'pending' ? (
                        <>
                            <Button variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setConfirm('decline')}>
                                Decline
                            </Button>
                            <Button variant="success" icon={<CheckCircle2 className="size-4" />} onClick={() => setConfirm('approve')}>
                                Approve & open account
                            </Button>
                        </>
                    ) : undefined
                }
            >
                {selected && (
                    <div className="space-y-7">
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={selected.status} />
                            <Badge tone={selected.type === 'business' ? 'brand' : 'neutral'}>{selected.type === 'business' ? 'Business account' : 'Personal account'}</Badge>
                            <Badge tone={selected.age >= 18 ? 'success' : 'danger'}>Age {selected.age}</Badge>
                            {selected.reviewer && <Badge tone="info">Reviewed by {selected.reviewer}</Badge>}
                        </div>

                        <Section title="Applicant">
                            <DetailList
                                items={[
                                    ['First name', selected.first_name],
                                    ['Last name', selected.last_name],
                                    ['Email', selected.email],
                                    ['Phone', selected.phone],
                                    ['Date of birth', formatDate(selected.date_of_birth, false)],
                                    ['Nationality', countryName[selected.nationality] ?? selected.nationality],
                                ]}
                            />
                        </Section>

                        <Section title="Address">
                            <DetailList
                                items={[
                                    ['Street', selected.address.street],
                                    ['Postal code', selected.address.postal_code],
                                    ['City', selected.address.city],
                                    ['Country', countryName[selected.address.country] ?? selected.address.country],
                                ]}
                            />
                        </Section>

                        {selected.type === 'business' && (
                            <Section title="Business">
                                <DetailList
                                    items={[
                                        ['Company name', selected.business_name],
                                        ['Registration number', selected.registration_number],
                                        ['VAT number', selected.vat_number],
                                    ]}
                                />
                            </Section>
                        )}

                        <Section title="Identity document">
                            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                <DetailList
                                    items={[
                                        ['Document', ID_DOCUMENT_LABEL[selected.id_document_type] ?? selected.id_document_type],
                                        ['Number', <span className="font-mono">{selected.id_document_number}</span>],
                                        ['File type', selected.id_document_mime],
                                        ['Submitted from IP', selected.ip_address],
                                    ]}
                                />
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-4"
                                    icon={<FileSearch className="size-4" />}
                                    onClick={() => openFile(`/admin/registrations/${selected.id}/document`).catch((e) => toast.error(errorMessage(e)))}
                                >
                                    View ID document
                                </Button>
                                <p className="mt-2 text-[11px] text-ink-500">Viewing the document is recorded in the audit log. The number is stored encrypted and shown masked.</p>
                            </div>
                        </Section>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={confirm === 'approve'}
                title="Approve application"
                description="Creates the customer, opens a EUR account with a fresh IBAN and emails a welcome message. The applicant can sign in straight away."
                confirmLabel="Approve"
                tone="success"
                onConfirm={approve}
                onClose={() => setConfirm(null)}
            >
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <Checkbox
                        checked={issueCard}
                        onChange={(e) => setIssueCard(e.target.checked)}
                        label={
                            <span>
                                <span className="font-medium text-white">Also issue a virtual debit card</span>
                                <span className="mt-0.5 block text-xs text-ink-400">Active immediately, linked to the new account.</span>
                            </span>
                        }
                    />
                </div>
                <p className="flex items-center gap-2 text-xs text-ink-400">
                    <ShieldCheck className="size-3.5 text-success-400" /> Checked ID document and age (18+)?
                </p>
            </ConfirmDialog>

            <ConfirmDialog
                open={confirm === 'decline'}
                title="Decline and delete application"
                description="The application and the uploaded ID document are deleted permanently (data minimisation, GDPR). The applicant receives an email."
                confirmLabel="Decline & delete"
                tone="danger"
                reason={{ label: 'Reason (included in the email)', required: false, placeholder: 'e.g. The ID document was not readable' }}
                onConfirm={decline}
                onClose={() => setConfirm(null)}
            />
        </div>
    );
}
