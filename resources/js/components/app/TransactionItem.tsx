import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Building2, Globe2, LifeBuoy, PiggyBank, Repeat, XCircle, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { Transaction } from '@/lib/types';
import { cn, formatDate, formatIban, money, timeAgo } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { CopyButton } from '@/components/app/CopyButton';

const TYPE_ICON = {
    internal_transfer: Repeat,
    sepa: Building2,
    sepa_instant: Zap,
    swift: Globe2,
    deposit: PiggyBank,
} as const;

export function TxIcon({ tx, className }: { tx: Pick<Transaction, 'type' | 'direction' | 'status'>; className?: string }) {
    const Icon = tx.direction === 'in' ? (tx.type === 'deposit' ? PiggyBank : ArrowDownLeft) : (TYPE_ICON[tx.type] ?? ArrowUpRight);
    const muted = tx.status === 'rejected' || tx.status === 'cancelled' || tx.status === 'reversed';
    return (
        <span
            className={cn(
                'grid size-10 shrink-0 place-items-center rounded-xl',
                muted ? 'bg-white/5 text-ink-400' : tx.direction === 'in' ? 'bg-success-500/12 text-success-400' : 'bg-brand-500/15 text-brand-200',
                className,
            )}
        >
            <Icon className="size-4.5" />
        </span>
    );
}

/** Signed amount: money in is lime, out is white; failed payments are struck through. */
export function TxAmount({ tx, className }: { tx: Transaction; className?: string }) {
    const muted = tx.status === 'rejected' || tx.status === 'cancelled';
    const signed = tx.direction === 'in' ? tx.amount_minor : -tx.total_minor;
    return (
        <span
            className={cn(
                'font-display font-semibold tabular-nums',
                muted ? 'text-ink-400 line-through' : tx.direction === 'in' ? 'text-success-400' : 'text-white',
                tx.status === 'reversed' && 'text-ink-300 line-through',
                className,
            )}
        >
            {money(signed, { sign: true })}
        </span>
    );
}

export function txTitle(tx: Transaction): string {
    if (tx.type === 'deposit') return tx.counterparty.name ?? 'Deposit';
    return tx.counterparty.name ?? tx.type_label;
}

/** Compact list row used on the dashboard and in the transactions list. */
export function TxRow({ tx, onClick }: { tx: Transaction; onClick?: () => void }) {
    return (
        <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.04]">
            <TxIcon tx={tx} />
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-white">{txTitle(tx)}</span>
                <span className="block truncate text-xs text-ink-400">
                    {tx.type_label} · {timeAgo(tx.created_at)}
                    {tx.description ? ` · ${tx.description}` : ''}
                </span>
            </span>
            <span className="flex flex-col items-end gap-1">
                <TxAmount tx={tx} className="text-sm" />
                {tx.status !== 'completed' && <StatusBadge status={tx.status} />}
            </span>
        </button>
    );
}

function Detail({ label, value, copy }: { label: string; value: ReactNode; copy?: string | null }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2.5">
            <dt className="text-sm text-ink-400">{label}</dt>
            <dd className="flex items-center gap-1 text-right text-sm text-ink-100">
                <span className="break-all">{value ?? '—'}</span>
                {copy && <CopyButton value={copy} />}
            </dd>
        </div>
    );
}

/** Customer-side detail drawer: full details, cancel while pending, raise a ticket about it. */
export function TransactionDrawer({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [confirmCancel, setConfirmCancel] = useState(false);

    const cancel = useMutation({
        mutationFn: async (id: string) => (await api.post<{ data: Transaction }>(`/transactions/${id}/cancel`)).data.data,
        onSuccess: () => {
            toast.success('Payment cancelled. The held amount is available again.');
            void queryClient.invalidateQueries({ queryKey: ['transactions'] });
            void queryClient.invalidateQueries({ queryKey: ['overview'] });
            void queryClient.invalidateQueries({ queryKey: ['accounts'] });
            onClose();
        },
    });

    const canCancel = tx?.status === 'pending' && tx.direction === 'out';

    return (
        <>
            <Modal open={!!tx} onClose={onClose} drawer title={tx ? txTitle(tx) : ''} description={tx?.type_label}>
                {tx && (
                    <div className="space-y-6">
                        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-linear-to-br from-white/[0.06] to-transparent p-5">
                            <div className="flex items-center gap-3">
                                <TxIcon tx={tx} className="size-12" />
                                <div>
                                    <TxAmount tx={tx} className="text-3xl" />
                                    <div className="mt-1 flex items-center gap-2">
                                        <StatusBadge status={tx.status} />
                                        <span className="text-xs text-ink-400">{formatDate(tx.created_at)}</span>
                                    </div>
                                </div>
                            </div>
                            {tx.status === 'pending' && (
                                <p className="mt-4 rounded-xl bg-warning-400/10 px-3 py-2 text-xs text-warning-400">
                                    Waiting for review by BankTech. The amount is held on your account and released if the payment is rejected or cancelled.
                                </p>
                            )}
                            {tx.decision_reason && (tx.status === 'rejected' || tx.status === 'cancelled' || tx.status === 'reversed') && (
                                <p className="mt-4 rounded-xl bg-danger-500/10 px-3 py-2 text-xs text-danger-400">Reason: {tx.decision_reason}</p>
                            )}
                        </div>

                        <dl className="divide-y divide-white/5">
                            <Detail label="Reference" value={<span className="font-mono">{tx.reference}</span>} copy={tx.reference} />
                            <Detail label={tx.direction === 'in' ? 'From' : 'To'} value={tx.counterparty.name} />
                            {tx.counterparty.iban && <Detail label="IBAN" value={<span className="font-mono">{formatIban(tx.counterparty.iban)}</span>} copy={tx.counterparty.iban} />}
                            {tx.counterparty.account_number && <Detail label="Account number" value={tx.counterparty.account_number} />}
                            {tx.counterparty.bic && <Detail label="BIC" value={tx.counterparty.bic} />}
                            {tx.account && <Detail label={tx.direction === 'in' ? 'Into account' : 'From account'} value={tx.account.name} />}
                            <Detail label="Amount" value={money(tx.amount_minor)} />
                            {tx.direction === 'out' && <Detail label="Fee" value={tx.fee_minor ? money(tx.fee_minor) : 'Free'} />}
                            {tx.direction === 'out' && <Detail label="Total debited" value={money(tx.total_minor)} />}
                            {tx.description && <Detail label="Description" value={tx.description} />}
                            {tx.purpose && <Detail label="Purpose" value={tx.purpose.replace(/_/g, ' ')} />}
                            {tx.end_to_end_id && <Detail label="End-to-end ID" value={<span className="font-mono text-xs">{tx.end_to_end_id}</span>} copy={tx.end_to_end_id} />}
                            {tx.completed_at && <Detail label="Completed" value={formatDate(tx.completed_at)} />}
                        </dl>

                        <div className="flex flex-wrap gap-2">
                            {canCancel && (
                                <Button variant="danger" icon={<XCircle className="size-4" />} onClick={() => setConfirmCancel(true)}>
                                    Cancel payment
                                </Button>
                            )}
                            <Link
                                to={`/app/support?tx=${encodeURIComponent(tx.reference)}`}
                                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 px-5 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/5"
                            >
                                <LifeBuoy className="size-4" /> Ask about this payment
                            </Link>
                        </div>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={confirmCancel}
                title="Cancel this payment?"
                description="It has not been sent yet. The held amount and the fee become available again immediately."
                confirmLabel="Cancel payment"
                tone="danger"
                onClose={() => setConfirmCancel(false)}
                onConfirm={() => tx && cancel.mutateAsync(tx.id)}
            />
        </>
    );
}
