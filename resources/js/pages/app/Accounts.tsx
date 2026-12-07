import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeftRight, Download, FileSpreadsheet, Landmark, LifeBuoy, Lock, Wallet } from 'lucide-react';
import { api, downloadFile, errorMessage } from '@/lib/api';
import type { Account } from '@/lib/types';
import { formatDate, formatIban, money } from '@/lib/utils';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/Badge';
import { CopyButton } from '@/components/app/CopyButton';
import { MoneyCounter } from '@/components/app/MoneyCounter';

/** Local calendar day as YYYY-MM-DD (toISOString would shift to UTC and give the previous day in Europe). */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function Accounts() {
    const [statementFor, setStatementFor] = useState<Account | null>(null);

    const accounts = useQuery({
        queryKey: ['accounts'],
        queryFn: async () => (await api.get<{ data: Account[] }>('/accounts')).data.data,
    });

    return (
        <div>
            <PageHeader
                eyebrow="Accounts"
                title="Your euro accounts"
                description="Every account has its own German IBAN. Balances come straight from the double-entry ledger; money on hold belongs to payments waiting for review."
            />

            {accounts.isLoading && (
                <div className="grid gap-5 lg:grid-cols-2">
                    {Array.from({ length: 2 }).map((_, i) => (
                        <Skeleton key={i} className="h-72 rounded-2xl" />
                    ))}
                </div>
            )}

            {accounts.data?.length === 0 && (
                <Card>
                    <EmptyState icon={<Wallet className="size-6" />} title="No accounts yet" description="Your account is opened by our team when your application is approved." />
                </Card>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
                {accounts.data?.map((a, i) => (
                    <motion.div key={a.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                        <Card className="group relative overflow-hidden">
                            <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.22),transparent_65%)] transition-transform duration-700 group-hover:scale-125" />
                            <div className="relative p-6">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-11 place-items-center rounded-xl bg-brand-gradient text-white shadow-glow">
                                            <Landmark className="size-5" />
                                        </span>
                                        <div>
                                            <p className="font-display text-lg font-semibold text-white">{a.name}</p>
                                            <p className="text-xs text-ink-400">Opened {formatDate(a.created_at, false)}</p>
                                        </div>
                                    </div>
                                    <StatusBadge status={a.status} />
                                </div>

                                <div className="mt-6">
                                    <p className="text-xs text-ink-400">Available</p>
                                    <MoneyCounter minor={a.available_minor} className="font-display text-3xl font-semibold tracking-tight text-white" />
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    <div className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
                                        <p className="text-[11px] text-ink-400">Ledger balance</p>
                                        <p className="text-sm font-semibold text-white tabular-nums">{money(a.balance_minor)}</p>
                                    </div>
                                    <div className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
                                        <p className="flex items-center gap-1 text-[11px] text-ink-400">
                                            <Lock className="size-3" /> On hold
                                        </p>
                                        <p className="text-sm font-semibold text-white tabular-nums">{money(a.held_minor)}</p>
                                    </div>
                                </div>

                                <dl className="mt-5 space-y-2 rounded-xl border border-white/5 bg-ink-950/40 p-4 text-sm">
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-ink-400">IBAN</dt>
                                        <dd className="flex items-center gap-1 font-mono text-ink-100">
                                            {formatIban(a.iban)}
                                            {a.iban && <CopyButton value={a.iban} label="IBAN copied" />}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-ink-400">BIC</dt>
                                        <dd className="flex items-center gap-1 font-mono text-ink-100">
                                            {a.bic}
                                            {a.bic && <CopyButton value={a.bic} label="BIC copied" />}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-ink-400">Currency</dt>
                                        <dd className="text-ink-100">EUR</dd>
                                    </div>
                                </dl>

                                {a.status === 'frozen' && (
                                    <p className="mt-4 rounded-xl bg-aqua-400/10 px-3 py-2 text-xs text-aqua-300">
                                        This account is frozen by BankTech: payments in and out are paused. Contact support for details.
                                    </p>
                                )}

                                <div className="mt-5 flex flex-wrap gap-2">
                                    <Link
                                        to={`/app/transactions?account_id=${a.id}`}
                                        className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/15 px-3.5 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/5"
                                    >
                                        <ArrowLeftRight className="size-4" /> Transactions
                                    </Link>
                                    <Button size="sm" variant="secondary" icon={<FileSpreadsheet className="size-4" />} onClick={() => setStatementFor(a)}>
                                        Statement
                                    </Button>
                                    {a.iban && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={async () => {
                                                await navigator.clipboard.writeText(`${a.name}\nIBAN: ${formatIban(a.iban)}\nBIC: ${a.bic}\nBank: BankTech`);
                                                toast.success('Account details copied');
                                            }}
                                        >
                                            Share details
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </Card>
                    </motion.div>
                ))}
            </div>

            {accounts.data && accounts.data.length > 0 && (
                <p className="mt-6 flex items-center gap-2 text-sm text-ink-400">
                    <LifeBuoy className="size-4" /> Need another account (e.g. savings)?{' '}
                    <Link to="/app/support" className="text-brand-200 hover:text-white">
                        Ask our team
                    </Link>
                </p>
            )}

            <StatementDialog account={statementFor} onClose={() => setStatementFor(null)} />
        </div>
    );
}

function StatementDialog({ account, onClose }: { account: Account | null; onClose: () => void }) {
    const today = new Date();
    const [from, setFrom] = useState(isoDay(new Date(today.getFullYear(), today.getMonth(), 1)));
    const [to, setTo] = useState(isoDay(today));
    const [busy, setBusy] = useState(false);

    const download = async () => {
        if (!account) return;
        setBusy(true);
        try {
            await downloadFile(`/accounts/${account.id}/statement`, `BankTech-statement-${from}-${to}.csv`, { from, to });
            toast.success('Statement downloaded');
            onClose();
        } catch (e) {
            toast.error(errorMessage(e, 'Could not create the statement.'));
        } finally {
            setBusy(false);
        }
    };

    const presets = [
        { label: 'This month', from: new Date(today.getFullYear(), today.getMonth(), 1) },
        { label: 'Last 30 days', from: new Date(Date.now() - 29 * 86400000) },
        { label: 'Last 90 days', from: new Date(Date.now() - 89 * 86400000) },
        { label: 'This year', from: new Date(today.getFullYear(), 0, 1) },
    ];

    return (
        <Modal
            open={!!account}
            onClose={onClose}
            title="Download statement"
            description={account ? `${account.name} · ${formatIban(account.iban)}` : undefined}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={download} loading={busy} icon={<Download className="size-4" />}>
                        Download CSV
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                    {presets.map((p) => (
                        <button
                            key={p.label}
                            onClick={() => {
                                setFrom(isoDay(p.from));
                                setTo(isoDay(today));
                            }}
                            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-ink-200 transition hover:border-brand-400/50 hover:text-white"
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <Input label="From" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
                    <Input label="To" type="date" value={to} min={from} max={isoDay(today)} onChange={(e) => setTo(e.target.value)} />
                </div>
                <p className="text-xs text-ink-400">
                    Built from the ledger, one line per booking including fees, with the running balance. Opens in Excel, Numbers or Google Sheets.
                </p>
            </div>
        </Modal>
    );
}
