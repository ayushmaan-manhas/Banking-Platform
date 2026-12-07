import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Ban, CheckCircle2, FileText, RotateCcw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage, openFile } from '@/lib/api';
import type { Transaction } from '@/lib/types';
import { cn, formatDate, formatIban, money } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { CopyButton } from '@/components/app/CopyButton';
import { DetailList, Section, useAdminRefresh } from './common';

type Action = 'approve' | 'reject' | 'cancel' | 'reverse';

const ACTIONS: Record<Action, { title: string; description: string; confirm: string; tone: 'primary' | 'danger' | 'success'; reason: { label: string; required: boolean; placeholder: string }; field: 'note' | 'reason'; done: string }> = {
    approve: {
        title: 'Approve payment',
        description: 'Releases the hold and posts the journal. The customer is notified.',
        confirm: 'Approve',
        tone: 'success',
        reason: { label: 'Internal note (optional)', required: false, placeholder: 'e.g. Invoice checked' },
        field: 'note',
        done: 'Payment approved and settled',
    },
    reject: {
        title: 'Reject payment',
        description: 'The held amount and fee go back to the customer. They will see your reason.',
        confirm: 'Reject',
        tone: 'danger',
        reason: { label: 'Reason shown to the customer', required: true, placeholder: 'e.g. Supporting document does not match the payee' },
        field: 'reason',
        done: 'Payment rejected, funds released',
    },
    cancel: {
        title: 'Cancel payment',
        description: 'Withdraws the payment without a compliance decision. The hold is released.',
        confirm: 'Cancel payment',
        tone: 'danger',
        reason: { label: 'Reason (optional)', required: false, placeholder: 'e.g. Duplicate payment' },
        field: 'reason',
        done: 'Payment cancelled',
    },
    reverse: {
        title: 'Reverse completed payment',
        description: 'Posts a compensating journal. The original ledger entries stay untouched (append-only).',
        confirm: 'Reverse',
        tone: 'danger',
        reason: { label: 'Reason', required: true, placeholder: 'e.g. Fraud confirmed by the customer' },
        field: 'reason',
        done: 'Payment reversed with a compensating journal',
    },
};

/** Full transaction view for operators, with the actions the state machine allows. */
export function TransactionDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
    const refresh = useAdminRefresh();
    const [action, setAction] = useState<Action | null>(null);

    const query = useQuery({
        queryKey: ['admin', 'transaction', id],
        queryFn: async () => (await api.get<{ data: Transaction }>(`/admin/transactions/${id}`)).data.data,
        enabled: !!id,
    });
    const tx = query.data;

    const run = async (reason: string) => {
        if (!tx || !action) return;
        const config = ACTIONS[action];
        await api.post(`/admin/transactions/${tx.id}/${action}`, reason ? { [config.field]: reason } : {});
        toast.success(config.done, { description: tx.reference });
        await refresh();
    };

    const allowed: Action[] = tx?.status === 'pending' ? ['approve', 'reject', 'cancel'] : tx?.status === 'completed' ? ['reverse'] : [];
    const incoming = tx?.direction === 'in';

    return (
        <>
            <Modal
                open={!!id}
                onClose={onClose}
                drawer
                title={tx ? tx.reference : 'Transaction'}
                description={tx ? `${tx.type_label} · created ${formatDate(tx.created_at)}` : undefined}
                footer={
                    allowed.length > 0 ? (
                        <>
                            {allowed.includes('cancel') && (
                                <Button variant="ghost" icon={<Ban className="size-4" />} onClick={() => setAction('cancel')}>
                                    Cancel
                                </Button>
                            )}
                            {allowed.includes('reject') && (
                                <Button variant="danger" icon={<XCircle className="size-4" />} onClick={() => setAction('reject')}>
                                    Reject
                                </Button>
                            )}
                            {allowed.includes('approve') && (
                                <Button variant="success" icon={<CheckCircle2 className="size-4" />} onClick={() => setAction('approve')}>
                                    Approve
                                </Button>
                            )}
                            {allowed.includes('reverse') && (
                                <Button variant="danger" icon={<RotateCcw className="size-4" />} onClick={() => setAction('reverse')}>
                                    Reverse
                                </Button>
                            )}
                        </>
                    ) : undefined
                }
            >
                {query.isLoading || !tx ? (
                    query.isError ? (
                        <p className="text-sm text-danger-400">{errorMessage(query.error)}</p>
                    ) : (
                        <div className="space-y-4">
                            <Skeleton className="h-28 w-full" />
                            <Skeleton className="h-40 w-full" />
                        </div>
                    )
                ) : (
                    <div className="space-y-7">
                        {/* Amount hero */}
                        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-linear-to-br from-white/[0.06] to-transparent p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className={cn('grid size-11 place-items-center rounded-xl', incoming ? 'bg-success-500/12 text-success-400' : 'bg-brand-500/15 text-brand-200')}>
                                        {incoming ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
                                    </span>
                                    <div>
                                        <div className="font-display text-3xl font-semibold tracking-tight text-white tabular-nums">{money(incoming ? tx.amount_minor : -tx.amount_minor, { sign: true })}</div>
                                        <div className="text-xs text-ink-400">
                                            Fee {money(tx.fee_minor)} · total debited {money(incoming ? 0 : tx.total_minor)}
                                        </div>
                                    </div>
                                </div>
                                <StatusBadge status={tx.status} />
                            </div>
                            {tx.decision_reason && (
                                <p className="mt-4 rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-ink-200">
                                    <span className="text-ink-400">Decision: </span>
                                    {tx.decision_reason}
                                    {tx.decider && <span className="text-ink-400"> — {tx.decider}</span>}
                                </p>
                            )}
                        </div>

                        <Section title="Customer">
                            <DetailList
                                items={[
                                    ['Customer', tx.user ? <Link to={`/admin/customers/${tx.user.id}`} className="text-brand-200 hover:underline">{tx.user.name}</Link> : '—'],
                                    ['Email', tx.user?.email],
                                    ['Account', tx.account?.name],
                                    ['IBAN', tx.account?.iban ? <span className="font-mono text-xs">{formatIban(tx.account.iban)}</span> : '—'],
                                ]}
                            />
                        </Section>

                        <Section title={incoming ? 'Sender' : 'Beneficiary'}>
                            <DetailList
                                items={[
                                    ['Name', tx.counterparty.name],
                                    ['Country', tx.counterparty.country],
                                    [
                                        tx.counterparty.iban ? 'IBAN' : 'Account number',
                                        tx.counterparty.iban || tx.counterparty.account_number ? (
                                            <span className="inline-flex items-center gap-1 font-mono text-xs">
                                                {tx.counterparty.iban ? formatIban(tx.counterparty.iban) : tx.counterparty.account_number}
                                                <CopyButton value={tx.counterparty.iban ?? tx.counterparty.account_number ?? ''} label="Copied" />
                                            </span>
                                        ) : (
                                            '—'
                                        ),
                                    ],
                                    ['BIC', tx.counterparty.bic],
                                ]}
                            />
                        </Section>

                        <Section title="Payment">
                            <DetailList
                                items={[
                                    ['Type', tx.type_label],
                                    ['Initiated by', tx.initiated_via === 'admin' ? <Badge tone="info">BankTech staff</Badge> : 'Customer'],
                                    ['Description', tx.description],
                                    ['Purpose', tx.purpose],
                                    ['End-to-end ID', tx.end_to_end_id ? <span className="font-mono text-xs">{tx.end_to_end_id}</span> : '—'],
                                    ['Completed', formatDate(tx.completed_at)],
                                    ['Decided', formatDate(tx.decided_at)],
                                    ['Linked leg', tx.linked_transaction_id ? <span className="font-mono text-xs">{tx.linked_transaction_id}</span> : '—'],
                                ]}
                            />
                            {tx.has_document && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<FileText className="size-4" />}
                                    onClick={() => openFile(`/admin/transactions/${tx.id}/document`).catch((e) => toast.error(errorMessage(e)))}
                                >
                                    View supporting document
                                </Button>
                            )}
                        </Section>

                        <Section title="Ledger entries">
                            {tx.ledger_entries && tx.ledger_entries.length > 0 ? (
                                <div className="overflow-x-auto rounded-xl border border-white/5">
                                    <table className="w-full min-w-[480px] text-xs">
                                        <thead>
                                            <tr className="border-b border-white/5 text-left text-ink-400">
                                                <th className="px-3 py-2 font-medium">Account</th>
                                                <th className="px-3 py-2 font-medium">Type</th>
                                                <th className="px-3 py-2 text-right font-medium">Amount</th>
                                                <th className="px-3 py-2 text-right font-medium">Balance after</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {tx.ledger_entries.map((e) => (
                                                <tr key={e.id} className="border-b border-white/5 last:border-0">
                                                    <td className="px-3 py-2">
                                                        <div className="text-ink-100">{e.account_name ?? '—'}</div>
                                                        <div className="font-mono text-[10px] text-ink-500">{e.account}</div>
                                                    </td>
                                                    <td className="px-3 py-2 text-ink-300">{e.entry_type}</td>
                                                    <td className={cn('px-3 py-2 text-right font-medium tabular-nums', e.amount_minor < 0 ? 'text-danger-400' : 'text-success-400')}>
                                                        {money(e.amount_minor, { sign: true })}
                                                    </td>
                                                    <td className="px-3 py-2 text-right text-ink-200 tabular-nums">{money(e.balance_after_minor)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot>
                                            <tr className="border-t border-white/10 text-ink-300">
                                                <td className="px-3 py-2" colSpan={2}>
                                                    Sum of all legs (must be zero per journal)
                                                </td>
                                                <td className="px-3 py-2 text-right font-semibold text-white tabular-nums">{money(tx.ledger_entries.reduce((s, e) => s + e.amount_minor, 0))}</td>
                                                <td />
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            ) : (
                                <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-sm text-ink-400">
                                    {tx.status === 'pending' ? 'Nothing posted yet: the amount is only held until a decision.' : 'No ledger entries on this leg.'}
                                </p>
                            )}
                        </Section>
                    </div>
                )}
            </Modal>

            {action && tx && (
                <ConfirmDialog
                    open
                    title={ACTIONS[action].title}
                    description={ACTIONS[action].description}
                    confirmLabel={ACTIONS[action].confirm}
                    tone={ACTIONS[action].tone}
                    reason={ACTIONS[action].reason}
                    onConfirm={run}
                    onClose={() => setAction(null)}
                >
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                        <div className="flex justify-between gap-3">
                            <span className="text-ink-300">{tx.reference}</span>
                            <span className="font-semibold text-white tabular-nums">{money(tx.amount_minor)}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-ink-400">
                            {tx.user?.name} → {tx.counterparty.name ?? '—'}
                        </div>
                    </div>
                </ConfirmDialog>
            )}
        </>
    );
}
