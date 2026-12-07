import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
    ArrowDownLeft,
    ArrowLeft,
    ArrowUpRight,
    Banknote,
    CreditCard,
    KeyRound,
    LifeBuoy,
    LogOut,
    Monitor,
    Plus,
    ShieldCheck,
    ShieldOff,
    Smartphone,
    UserRoundCheck,
    UserRoundX,
    Users,
    Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';
import { useCountries } from '@/lib/queries';
import type { Account, Transaction } from '@/lib/types';
import { cn, formatDate, formatIban, money, timeAgo } from '@/lib/utils';
import { Card, CardBody, CardHeader, EmptyState, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { DataTable, type Column } from '@/components/ui/Table';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { CopyButton } from '@/components/app/CopyButton';
import { BankCardFace, DESIGN_TONE } from '@/components/marketing/BankCard';
import { Avatar, CARD_SWATCH, DetailList, useAdminRefresh } from '@/components/admin/common';
import { DepositDialog } from '@/components/admin/DepositDialog';
import { TransactionDrawer } from '@/components/admin/TransactionDrawer';
import type { CustomerDetail } from '@/components/admin/types';

type Confirm = 'suspend' | 'activate' | 'unlock' | 'revoke' | null;

export default function CustomerShow() {
    const { id = '' } = useParams();
    const refresh = useAdminRefresh();
    const countries = useCountries();
    const countryName = (code: string | null) => (code ? countries.data?.find((c) => c.code === code)?.name ?? code : '—');

    const [confirm, setConfirm] = useState<Confirm>(null);
    const [deposit, setDeposit] = useState<Account | null>(null);
    const [openAccount, setOpenAccount] = useState(false);
    const [issueCard, setIssueCard] = useState(false);
    const [openTx, setOpenTx] = useState<string | null>(null);

    const query = useQuery({
        queryKey: ['admin', 'customer', id],
        queryFn: async () => (await api.get<CustomerDetail>(`/admin/customers/${id}`)).data,
    });

    if (query.isError) {
        return (
            <Card>
                <EmptyState icon={<Users className="size-6" />} title="Customer not found" description={errorMessage(query.error)} action={<Link to="/admin/customers" className="text-sm text-brand-200 hover:underline">Back to customers</Link>} />
            </Card>
        );
    }

    if (query.isLoading || !query.data) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <div className="grid gap-6 lg:grid-cols-3">
                    <Skeleton className="h-80 rounded-2xl" />
                    <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
                </div>
            </div>
        );
    }

    const { data: customer, cards, payees, transactions, tickets, sessions } = query.data;
    const accounts = customer.accounts ?? [];
    const suspended = customer.status === 'suspended';
    const total = accounts.reduce((s, a) => s + a.balance_minor, 0);

    const act = async (kind: Exclude<Confirm, null>, reason: string) => {
        if (kind === 'suspend' || kind === 'activate') {
            await api.patch(`/admin/customers/${id}/status`, { status: kind === 'suspend' ? 'suspended' : 'active', reason: reason || null });
            toast.success(kind === 'suspend' ? 'Customer suspended and signed out everywhere' : 'Customer reactivated');
        } else if (kind === 'unlock') {
            await api.post(`/admin/customers/${id}/unlock-pin`);
            toast.success('PIN unlocked');
        } else {
            const res = await api.post<{ message: string }>(`/admin/customers/${id}/revoke-sessions`);
            toast.success(res.data.message);
        }
        await refresh();
    };

    const txColumns: Column<Transaction>[] = [
        {
            key: 'tx',
            header: 'Transaction',
            cell: (t) => (
                <div className="flex items-center gap-3">
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', t.direction === 'in' ? 'bg-success-500/12 text-success-400' : 'bg-brand-500/15 text-brand-200')}>
                        {t.direction === 'in' ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate text-white">{t.counterparty.name ?? t.type_label}</div>
                        <div className="text-xs text-ink-400">
                            {t.type_label} · {t.reference}
                        </div>
                    </div>
                </div>
            ),
        },
        { key: 'date', header: 'Date', cell: (t) => <span className="text-ink-300">{formatDate(t.created_at)}</span> },
        { key: 'status', header: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
        {
            key: 'amount',
            header: 'Amount',
            align: 'right',
            cell: (t) => (
                <span className={cn('font-medium tabular-nums', t.direction === 'in' ? 'text-success-400' : 'text-white')}>{money(t.direction === 'in' ? t.amount_minor : -t.amount_minor, { sign: true })}</span>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-white">
                <ArrowLeft className="size-4" /> Customers
            </Link>

            {/* Identity header */}
            <Card className="relative overflow-hidden">
                <div aria-hidden className="pointer-events-none absolute -top-24 -left-10 size-72 rounded-full bg-brand-500/15 blur-3xl" />
                <div className="relative flex flex-wrap items-center gap-5 p-5 sm:p-6">
                    <Avatar name={customer.display_name} className="size-14 rounded-2xl text-base" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">{customer.display_name}</h1>
                            <StatusBadge status={customer.status} />
                            <Badge tone={customer.type === 'business' ? 'brand' : 'neutral'}>{customer.type === 'business' ? 'Business' : 'Personal'}</Badge>
                            {customer.pin_locked_until && <Badge tone="warning">PIN locked until {formatDate(customer.pin_locked_until)}</Badge>}
                        </div>
                        <p className="mt-1 text-sm text-ink-300">
                            {customer.email} · customer since {formatDate(customer.created_at, false)}
                        </p>
                    </div>
                    <div className="text-right">
                        <div className="text-xs text-ink-400">Total balance</div>
                        <div className="font-display text-2xl font-semibold text-white tabular-nums">{money(total)}</div>
                    </div>
                </div>
                <div className="relative flex flex-wrap gap-2 border-t border-white/5 px-5 py-3 sm:px-6">
                    {suspended ? (
                        <Button size="sm" variant="success" icon={<UserRoundCheck className="size-4" />} onClick={() => setConfirm('activate')}>
                            Reactivate
                        </Button>
                    ) : (
                        <Button size="sm" variant="outline" icon={<UserRoundX className="size-4" />} onClick={() => setConfirm('suspend')}>
                            Suspend
                        </Button>
                    )}
                    {customer.pin_locked_until && (
                        <Button size="sm" variant="outline" icon={<KeyRound className="size-4" />} onClick={() => setConfirm('unlock')}>
                            Unlock PIN
                        </Button>
                    )}
                    <Button size="sm" variant="outline" icon={<LogOut className="size-4" />} onClick={() => setConfirm('revoke')} disabled={sessions.length === 0}>
                        Sign out all devices
                    </Button>
                    <div className="ml-auto flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => setOpenAccount(true)} disabled={suspended}>
                            Open account
                        </Button>
                        <Button size="sm" icon={<CreditCard className="size-4" />} onClick={() => setIssueCard(true)} disabled={suspended || accounts.every((a) => a.status !== 'active')}>
                            Issue card
                        </Button>
                    </div>
                </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Profile */}
                <Card>
                    <CardHeader title="Profile" />
                    <CardBody>
                        <DetailList
                            className="sm:grid-cols-1"
                            items={[
                                ['Legal name', customer.name],
                                ...(customer.type === 'business'
                                    ? ([
                                          ['Company', customer.business_name],
                                          ['Registration no.', customer.registration_number],
                                          ['VAT no.', customer.vat_number],
                                      ] as [string, string | null][])
                                    : []),
                                ['Phone', customer.phone],
                                ['Date of birth', formatDate(customer.date_of_birth, false)],
                                ['Nationality', countryName(customer.nationality)],
                                ['Address', [customer.address.street, [customer.address.postal_code, customer.address.city].filter(Boolean).join(' '), countryName(customer.address.country)].filter(Boolean).join(', ')],
                                [
                                    'Transaction PIN',
                                    customer.has_pin ? (
                                        <span className="inline-flex items-center gap-1.5 text-success-400">
                                            <ShieldCheck className="size-4" /> Set
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-warning-400">
                                            <ShieldOff className="size-4" /> Not set yet
                                        </span>
                                    ),
                                ],
                                ['Last sign-in', customer.last_login_at ? `${formatDate(customer.last_login_at)} (${timeAgo(customer.last_login_at)})` : 'Never'],
                            ]}
                        />
                    </CardBody>
                </Card>

                {/* Accounts */}
                <Card className="lg:col-span-2">
                    <CardHeader title="Accounts" description={`${accounts.length} account${accounts.length === 1 ? '' : 's'} · max 5 open`} />
                    {accounts.length === 0 ? (
                        <EmptyState icon={<Wallet className="size-6" />} title="No accounts" />
                    ) : (
                        <ul className="divide-y divide-white/5">
                            {accounts.map((a, i) => (
                                <motion.li key={a.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                                    <span className="grid size-10 place-items-center rounded-xl bg-white/[0.05] text-ink-200">
                                        <Wallet className="size-5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-white">{a.name}</span>
                                            <StatusBadge status={a.status} />
                                        </div>
                                        <div className="mt-0.5 flex items-center gap-1 font-mono text-xs text-ink-400">
                                            {formatIban(a.iban)} {a.iban && <CopyButton value={a.iban} label="IBAN copied" />}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-semibold text-white tabular-nums">{money(a.balance_minor)}</div>
                                        <div className="text-xs text-ink-400 tabular-nums">
                                            {money(a.available_minor)} available{a.held_minor ? ` · ${money(a.held_minor)} held` : ''}
                                        </div>
                                    </div>
                                    <Button size="sm" variant="outline" icon={<Banknote className="size-4" />} onClick={() => setDeposit(a)} disabled={a.status === 'closed'}>
                                        Deposit
                                    </Button>
                                </motion.li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            {/* Cards */}
            <Card>
                <CardHeader
                    title="Cards"
                    description="Approve, reject and block cards from the Cards queue."
                    actions={
                        <Link to="/admin/cards" className="text-xs font-medium text-brand-200 hover:underline">
                            Cards queue
                        </Link>
                    }
                />
                {cards.length === 0 ? (
                    <EmptyState icon={<CreditCard className="size-6" />} title="No cards yet" description="Issue a virtual or physical card to this customer." />
                ) : (
                    <CardBody className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                        {cards.map((c) => (
                            <div key={c.id} className="space-y-2">
                                <BankCardFace
                                    size="sm"
                                    tone={DESIGN_TONE[c.design] ?? 'violet'}
                                    holder={c.cardholder_name}
                                    last4={c.last4 ?? '••••'}
                                    expiry={c.expiry ?? '••/••'}
                                    label={c.type === 'virtual' ? 'Virtual' : 'Physical'}
                                    frozen={c.status === 'frozen'}
                                    className={cn(['blocked', 'rejected', 'cancelled'].includes(c.status) && 'opacity-50 grayscale')}
                                />
                                <div className="flex items-center justify-between text-xs">
                                    <StatusBadge status={c.status} />
                                    <span className="text-ink-400">limit {money(c.daily_limit_minor)}/day</span>
                                </div>
                            </div>
                        ))}
                    </CardBody>
                )}
            </Card>

            {/* Transactions */}
            <Card>
                <CardHeader
                    title="Recent transactions"
                    description="Latest 15 across all accounts"
                    actions={
                        <Link to={`/admin/transactions?status=&user_id=${customer.id}`} className="text-xs font-medium text-brand-200 hover:underline">
                            All transactions
                        </Link>
                    }
                />
                <DataTable columns={txColumns} rows={transactions} rowKey={(t) => t.id} onRowClick={(t) => setOpenTx(t.id)} empty={<EmptyState title="No transactions yet" />} />
            </Card>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader title="Payees" description={`${payees.length} saved`} />
                    <ul className="divide-y divide-white/5">
                        {payees.length === 0 && <li className="px-5 py-6 text-center text-sm text-ink-400 sm:px-6">No payees</li>}
                        {payees.map((p) => (
                            <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                                <div className="min-w-0">
                                    <div className="truncate text-sm text-white">{p.name}</div>
                                    <div className="truncate font-mono text-[11px] text-ink-400">{p.iban ? formatIban(p.iban) : p.account_number}</div>
                                </div>
                                <StatusBadge status={p.status} />
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card>
                    <CardHeader title="Support tickets" description="Latest 10" />
                    <ul className="divide-y divide-white/5">
                        {tickets.length === 0 && <li className="px-5 py-6 text-center text-sm text-ink-400 sm:px-6">No tickets</li>}
                        {tickets.map((t) => (
                            <li key={t.id}>
                                <Link to={`/admin/tickets/${t.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-white/[0.03] sm:px-6">
                                    <LifeBuoy className="size-4 shrink-0 text-ink-400" />
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate text-sm text-white">{t.subject}</div>
                                        <div className="text-[11px] text-ink-400">
                                            {t.reference} · {timeAgo(t.created_at)}
                                        </div>
                                    </div>
                                    <StatusBadge status={t.status} />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card>
                    <CardHeader title="Active sessions" description="Refresh-token families still alive" />
                    <ul className="divide-y divide-white/5">
                        {sessions.length === 0 && <li className="px-5 py-6 text-center text-sm text-ink-400 sm:px-6">Not signed in anywhere</li>}
                        {sessions.map((s) => (
                            <li key={s.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                                <span className="grid size-8 place-items-center rounded-lg bg-white/[0.05] text-ink-300">
                                    {s.client === 'mobile' ? <Smartphone className="size-4" /> : <Monitor className="size-4" />}
                                </span>
                                <div className="min-w-0">
                                    <div className="truncate text-sm text-white">{s.device_name ?? (s.client === 'mobile' ? 'Mobile app' : 'Web browser')}</div>
                                    <div className="text-[11px] text-ink-400">
                                        {s.ip_address ?? 'unknown IP'} · active {timeAgo(s.last_used_at)}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>

            {/* Dialogs */}
            <ConfirmDialog
                open={confirm === 'suspend'}
                title={`Suspend ${customer.display_name}?`}
                description="Every session is revoked immediately (not when the access token expires). Payments and sign-in are blocked until you reactivate."
                confirmLabel="Suspend"
                tone="danger"
                reason={{ label: 'Reason (audit log)', required: true, placeholder: 'e.g. Suspected account takeover' }}
                onConfirm={(r) => act('suspend', r)}
                onClose={() => setConfirm(null)}
            />
            <ConfirmDialog
                open={confirm === 'activate'}
                title={`Reactivate ${customer.display_name}?`}
                description="The customer can sign in and use their accounts again."
                confirmLabel="Reactivate"
                tone="success"
                onConfirm={(r) => act('activate', r)}
                onClose={() => setConfirm(null)}
            />
            <ConfirmDialog
                open={confirm === 'unlock'}
                title="Unlock transaction PIN"
                description="Resets the failed-attempt counter so the customer can confirm payments again. Do this only after verifying their identity."
                confirmLabel="Unlock PIN"
                onConfirm={(r) => act('unlock', r)}
                onClose={() => setConfirm(null)}
            />
            <ConfirmDialog
                open={confirm === 'revoke'}
                title="Sign out of all devices"
                description={`Revokes ${sessions.length} active session${sessions.length === 1 ? '' : 's'}. Refresh tokens stop working at once; access tokens die within 15 minutes because every request checks the session.`}
                confirmLabel="Sign out everywhere"
                tone="danger"
                onConfirm={(r) => act('revoke', r)}
                onClose={() => setConfirm(null)}
            />

            <DepositDialog account={deposit ? { id: deposit.id, name: deposit.name, iban: deposit.iban, owner: customer.display_name } : null} onClose={() => setDeposit(null)} />
            <OpenAccountDialog open={openAccount} customerId={customer.id} onClose={() => setOpenAccount(false)} />
            <IssueCardDialog open={issueCard} customerId={customer.id} accounts={accounts.filter((a) => a.status === 'active')} holder={customer.name} onClose={() => setIssueCard(false)} />
            <TransactionDrawer id={openTx} onClose={() => setOpenTx(null)} />
        </div>
    );
}

function OpenAccountDialog({ open, customerId, onClose }: { open: boolean; customerId: string; onClose: () => void }) {
    const refresh = useAdminRefresh();
    const [name, setName] = useState('Savings');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();

    const submit = async () => {
        setBusy(true);
        setError(undefined);
        try {
            const res = await api.post<{ data: Account }>(`/admin/customers/${customerId}/accounts`, { name: name.trim() });
            toast.success('Account opened', { description: formatIban(res.data.data.iban) });
            await refresh();
            onClose();
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={busy ? () => {} : onClose}
            size="sm"
            title="Open a new account"
            description="A new EUR account with its own IBAN, owned by this customer."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={busy}>
                        Cancel
                    </Button>
                    <Button onClick={submit} loading={busy} disabled={name.trim().length < 2}>
                        Open account
                    </Button>
                </>
            }
        >
            <Input label="Account name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={error} autoFocus />
        </Modal>
    );
}

const DESIGNS = ['aurora', 'midnight', 'glacier', 'sunset'] as const;

function IssueCardDialog({ open, customerId, accounts, holder, onClose }: { open: boolean; customerId: string; accounts: Account[]; holder: string; onClose: () => void }) {
    const refresh = useAdminRefresh();
    const [accountId, setAccountId] = useState('');
    const [type, setType] = useState<'virtual' | 'physical'>('virtual');
    const [design, setDesign] = useState<(typeof DESIGNS)[number]>('aurora');
    const [busy, setBusy] = useState(false);

    const account = accountId || accounts[0]?.id || '';

    const submit = async () => {
        setBusy(true);
        try {
            await api.post('/admin/cards', { user_id: customerId, account_id: account, type, design });
            toast.success(type === 'virtual' ? 'Virtual card issued and active' : 'Physical card issued and marked as shipped');
            await refresh();
            onClose();
        } catch (e) {
            toast.error(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={busy ? () => {} : onClose}
            title="Issue a card"
            description="Provided directly by BankTech: no customer request needed."
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={busy}>
                        Cancel
                    </Button>
                    <Button onClick={submit} loading={busy} disabled={!account} icon={<CreditCard className="size-4" />}>
                        Issue {type} card
                    </Button>
                </>
            }
        >
            <div className="space-y-5">
                <div className="mx-auto max-w-xs">
                    <motion.div key={design + type} initial={{ rotateY: -12, opacity: 0.6 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: 'spring', damping: 18 }}>
                        <BankCardFace size="sm" tone={DESIGN_TONE[design]} holder={holder.toUpperCase()} last4="••••" expiry="••/••" label={type === 'virtual' ? 'Virtual' : 'Physical'} />
                    </motion.div>
                </div>
                <Select
                    label="Linked account"
                    value={account}
                    onChange={(e) => setAccountId(e.target.value)}
                    options={accounts.map((a) => ({ value: a.id, label: `${a.name} · ${formatIban(a.iban)}` }))}
                />
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Card type">
                    {(['virtual', 'physical'] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            role="radio"
                            aria-checked={type === t}
                            onClick={() => setType(t)}
                            className={cn('rounded-xl border px-4 py-3 text-left text-sm transition', type === t ? 'border-brand-400/60 bg-brand-500/10 text-white' : 'border-white/10 text-ink-300 hover:border-white/20')}
                        >
                            <span className="block font-medium capitalize">{t}</span>
                            <span className="block text-xs text-ink-400">{t === 'virtual' ? 'Active immediately' : 'Shipped, customer activates'}</span>
                        </button>
                    ))}
                </div>
                <div>
                    <div className="mb-1.5 text-[13px] font-medium text-ink-200">Design</div>
                    <div className="flex gap-2" role="radiogroup" aria-label="Card design">
                        {DESIGNS.map((d) => (
                            <button
                                key={d}
                                type="button"
                                role="radio"
                                aria-checked={design === d}
                                aria-label={d}
                                onClick={() => setDesign(d)}
                                title={d}
                                style={{ background: CARD_SWATCH[d] }}
                                className={cn('h-10 w-16 rounded-lg border border-white/15 ring-2 ring-offset-2 ring-offset-ink-900 transition', design === d ? 'ring-brand-300' : 'ring-transparent opacity-70 hover:opacity-100')}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </Modal>
    );
}
