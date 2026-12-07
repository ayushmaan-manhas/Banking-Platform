import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    Clock,
    FileUp,
    Globe2,
    Paperclip,
    Repeat,
    Search,
    Send,
    ShieldCheck,
    UserPlus,
    Wallet,
    Zap,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useAppConfig } from '@/lib/queries';
import type { Account, Payee, Quote, Transaction, TransactionType } from '@/lib/types';
import { cn, feeLabel, formatIban, idempotencyKey, initials, maskIban, money, toMinor } from '@/lib/utils';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { StepUpDialog } from '@/components/app/StepUpDialog';

type Target = { kind: 'payee'; payee: Payee } | { kind: 'own'; account: Account };
type Step = 'recipient' | 'details' | 'review' | 'done';

const TYPE_META: Record<string, { icon: typeof Zap; hint: string }> = {
    internal_transfer: { icon: Repeat, hint: 'Between BankTech accounts, instantly' },
    sepa_instant: { icon: Zap, hint: 'Arrives within seconds, 24/7' },
    sepa: { icon: Building2, hint: 'Standard euro transfer' },
    swift: { icon: Globe2, hint: 'Worldwide via correspondent banks' },
};

/** Which payment rails can reach this recipient (mirrors PaymentService::resolve on the server). */
function allowedTypes(target: Target | null): TransactionType[] {
    if (!target) return [];
    if (target.kind === 'own' || target.payee.is_internal) return ['internal_transfer'];
    const types: TransactionType[] = [];
    if (target.payee.is_sepa) types.push('sepa_instant', 'sepa');
    if (target.payee.bic) types.push('swift');
    return types;
}

const SEPA_TEXT = /^[\p{L}\p{N} /\-?:().,'+]*$/u;

export default function SendMoney() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const config = useAppConfig();

    const [step, setStep] = useState<Step>('recipient');
    const [target, setTarget] = useState<Target | null>(null);
    const [fromId, setFromId] = useState('');
    const [type, setType] = useState<TransactionType | ''>('');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [purpose, setPurpose] = useState('');
    const [supportingDoc, setSupportingDoc] = useState<File | null>(null);
    const [quote, setQuote] = useState<Quote | null>(null);
    const [quoting, setQuoting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pinOpen, setPinOpen] = useState(false);
    const [result, setResult] = useState<Transaction | null>(null);
    // One key per reviewed payment: a retry after a timeout reuses it, so the server never books it twice.
    const keyRef = useRef<string>('');

    const accounts = useQuery({
        queryKey: ['accounts'],
        queryFn: async () => (await api.get<{ data: Account[] }>('/accounts')).data.data,
    });
    const payees = useQuery({
        queryKey: ['payees'],
        queryFn: async () => (await api.get<{ data: Payee[] }>('/payees')).data.data,
    });

    const activeAccounts = useMemo(() => (accounts.data ?? []).filter((a) => a.status === 'active'), [accounts.data]);
    const from = activeAccounts.find((a) => a.id === fromId);
    const types = allowedTypes(target);
    const amountMinor = toMinor(amount);

    // Defaults: first active account; preselected payee from ?payee=<id> (the "Send" button on the payees page).
    useEffect(() => {
        if (!fromId && activeAccounts[0]) setFromId(activeAccounts[0].id);
    }, [activeAccounts, fromId]);

    useEffect(() => {
        const id = params.get('payee');
        const p = payees.data?.find((x) => x.id === id && x.status === 'active');
        if (p && !target) {
            setTarget({ kind: 'payee', payee: p });
            setStep('details');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payees.data]);

    useEffect(() => {
        if (types.length && !types.includes(type as TransactionType)) setType(types[0]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target]);

    const descriptionError = description && !SEPA_TEXT.test(description) ? "Use letters, digits, spaces and / - ? : ( ) . , ' + only." : undefined;
    const amountError = amount && amountMinor === null ? 'Enter an amount like 25 or 25.50.' : amountMinor !== null && from && amountMinor > from.available_minor ? `More than your available ${money(from.available_minor)}.` : undefined;
    const detailsValid = !!from && !!type && !!amountMinor && amountMinor > 0 && !descriptionError && !amountError && (type !== 'swift' || !!purpose);

    const body = () => ({
        account_id: fromId,
        ...(target?.kind === 'own' ? { to_account_id: target.account.id } : { payee_id: target?.kind === 'payee' ? target.payee.id : undefined }),
        type,
        amount_minor: amountMinor,
        description: description.trim() || null,
        purpose: type === 'swift' ? purpose : null,
    });

    const review = async () => {
        setQuoting(true);
        setError(null);
        try {
            const res = await api.post<{ data: Quote }>('/payments/quote', body());
            setQuote(res.data.data);
            keyRef.current = idempotencyKey();
            setSupportingDoc(null);
            setStep('review');
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setQuoting(false);
        }
    };

    const send = async (actionToken: string) => {
        const headers = { 'X-Action-Token': actionToken, 'Idempotency-Key': keyRef.current };
        let payload: FormData | ReturnType<typeof body> = body();

        if (supportingDoc) {
            const form = new FormData();
            Object.entries(payload).forEach(([k, v]) => v !== null && v !== undefined && form.append(k, String(v)));
            form.append('document', supportingDoc);
            payload = form;
        }

        const res = await api.post<{ data: Transaction }>('/payments', payload, { headers });
        setPinOpen(false);
        setResult(res.data.data);
        setStep('done');
        void queryClient.invalidateQueries({ queryKey: ['overview'] });
        void queryClient.invalidateQueries({ queryKey: ['accounts'] });
        void queryClient.invalidateQueries({ queryKey: ['transactions'] });
        if (res.headers['idempotent-replayed'] === 'true') toast.info('This payment was already submitted; showing the original.');
    };

    const reset = () => {
        setStep('recipient');
        setTarget(null);
        setAmount('');
        setDescription('');
        setPurpose('');
        setSupportingDoc(null);
        setQuote(null);
        setResult(null);
        setError(null);
    };

    const stepIndex = ['recipient', 'details', 'review', 'done'].indexOf(step);
    const recipientName = target?.kind === 'own' ? target.account.name : target?.payee.nickname || target?.payee.name;

    return (
        <div>
            <PageHeader eyebrow="Payments" title="Send money" description="SEPA, SEPA Instant, SWIFT and free BankTech transfers. Every payment is confirmed with your PIN." />

            <Stepper index={stepIndex} />

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
                <div className="min-w-0">
                    <AnimatePresence mode="wait">
                        <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
                            {step === 'recipient' && (
                                <RecipientStep
                                    payees={payees.data}
                                    loading={payees.isLoading || accounts.isLoading}
                                    accounts={activeAccounts}
                                    onPick={(t) => {
                                        setTarget(t);
                                        setError(null);
                                        setStep('details');
                                    }}
                                />
                            )}

                            {step === 'details' && target && (
                                <Card className="p-5 sm:p-6">
                                    <div className="space-y-6">
                                        <RecipientChip target={target} onChange={() => setStep('recipient')} />

                                        <Select
                                            label="From account"
                                            value={fromId}
                                            onChange={(e) => setFromId(e.target.value)}
                                            options={activeAccounts
                                                .filter((a) => target.kind !== 'own' || a.id !== target.account.id)
                                                .map((a) => ({ value: a.id, label: `${a.name} · ${money(a.available_minor)} available` }))}
                                        />

                                        <div>
                                            <p className="mb-2 text-[13px] font-medium text-ink-200">How should it travel?</p>
                                            {types.length === 0 ? (
                                                <p className="rounded-xl bg-warning-400/10 px-3 py-2 text-sm text-warning-400">
                                                    This payee is outside the SEPA zone and has no BIC, so no payment rail can reach it. Add the payee again with a BIC.
                                                </p>
                                            ) : (
                                                <div className="grid gap-2 sm:grid-cols-2">
                                                    {types.map((t) => {
                                                        const meta = config.data?.payment_types.find((p) => p.value === t);
                                                        const Icon = TYPE_META[t]?.icon ?? Send;
                                                        const active = type === t;
                                                        return (
                                                            <button
                                                                key={t}
                                                                type="button"
                                                                onClick={() => setType(t)}
                                                                aria-pressed={active}
                                                                className={cn(
                                                                    'relative flex items-start gap-3 rounded-xl border p-3.5 text-left transition',
                                                                    active ? 'border-brand-400/60 bg-brand-500/10 ring-4 ring-brand-500/10' : 'border-white/10 hover:border-white/25 hover:bg-white/[0.03]',
                                                                )}
                                                            >
                                                                <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', active ? 'bg-brand-gradient text-white' : 'bg-white/5 text-ink-300')}>
                                                                    <Icon className="size-4" />
                                                                </span>
                                                                <span className="min-w-0">
                                                                    <span className="block text-sm font-medium text-white">{meta?.label ?? t}</span>
                                                                    <span className="block text-xs text-ink-400">{TYPE_META[t]?.hint}</span>
                                                                    <span className="mt-1 block text-xs text-ink-300">
                                                                        {feeLabel(meta?.fee)} · {meta?.arrival}
                                                                    </span>
                                                                </span>
                                                                {active && <Check className="absolute top-3 right-3 size-4 text-brand-200" />}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <Input
                                                label="Amount"
                                                inputMode="decimal"
                                                placeholder="0.00"
                                                value={amount}
                                                onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
                                                error={amountError}
                                                leading={<span className="text-sm font-semibold">€</span>}
                                                className="h-14 font-display text-2xl font-semibold"
                                                hint={from ? `${money(from.available_minor)} available` : undefined}
                                            />
                                            {type === 'sepa_instant' && config.data && (
                                                <p className="mt-1.5 text-xs text-ink-400">SEPA Instant is limited to {money(config.data.limits.sepa_instant_max_minor)} per payment.</p>
                                            )}
                                        </div>

                                        <Input
                                            label="Description"
                                            placeholder="e.g. Invoice 2026-118"
                                            maxLength={140}
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            error={descriptionError}
                                            hint={`${description.length}/140 · shown to the recipient`}
                                        />

                                        {type === 'swift' && (
                                            <Select
                                                label="Purpose of payment"
                                                required
                                                value={purpose}
                                                onChange={(e) => setPurpose(e.target.value)}
                                                placeholder="Choose a purpose"
                                                options={config.data?.swift_purposes ?? []}
                                                hint="Required for international payments (anti-money-laundering rules)."
                                            />
                                        )}

                                        {error && <ErrorNote message={error} />}

                                        <div className="flex justify-between gap-2">
                                            <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep('recipient')}>
                                                Back
                                            </Button>
                                            <Button onClick={review} loading={quoting} disabled={!detailsValid}>
                                                Review payment <ArrowRight className="size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            )}

                            {step === 'review' && quote && target && (
                                <Card className="overflow-hidden">
                                    <div className="relative border-b border-white/5 bg-linear-to-br from-brand-500/15 via-transparent to-aqua-400/10 p-6 text-center">
                                        <p className="text-sm text-ink-300">You are sending</p>
                                        <p className="mt-1 font-display text-4xl font-semibold tracking-tight text-white tabular-nums">{money(quote.amount_minor)}</p>
                                        <p className="mt-2 text-sm text-ink-200">
                                            to <span className="font-medium text-white">{quote.recipient.name}</span>
                                        </p>
                                    </div>
                                    <div className="space-y-5 p-5 sm:p-6">
                                        <dl className="divide-y divide-white/5 text-sm">
                                            <Row label="Payment type" value={quote.type_label} />
                                            {quote.recipient.iban && <Row label="IBAN" value={<span className="font-mono">{formatIban(quote.recipient.iban)}</span>} />}
                                            {quote.recipient.account_number && <Row label="Account number" value={quote.recipient.account_number} />}
                                            {quote.recipient.bic && <Row label="BIC" value={quote.recipient.bic} />}
                                            <Row label="From" value={from?.name} />
                                            <Row label="Fee" value={quote.fee_minor ? money(quote.fee_minor) : 'Free'} />
                                            <Row label="Total debited" value={<span className="font-semibold text-white">{money(quote.total_minor)}</span>} />
                                            <Row label="Available afterwards" value={money(quote.available_after_minor)} />
                                            <Row label="Arrives" value={quote.arrival} />
                                            {description && <Row label="Description" value={description} />}
                                        </dl>

                                        {!quote.sufficient_funds && <ErrorNote message={`Not enough available money: you need ${money(quote.total_minor)} including the fee.`} />}

                                        {quote.requires_review && quote.sufficient_funds && (
                                            <p className="flex gap-2 rounded-xl bg-warning-400/10 px-3 py-2.5 text-xs text-warning-400">
                                                <Clock className="mt-0.5 size-4 shrink-0" />
                                                Our team reviews this payment before it is sent. The amount is held on your account meanwhile, and you can cancel until it is approved.
                                            </p>
                                        )}

                                        {quote.requires_document && (
                                            <div className="rounded-xl border border-dashed border-white/15 p-4">
                                                <p className="flex items-center gap-2 text-sm font-medium text-white">
                                                    <FileUp className="size-4 text-brand-200" /> Supporting document required
                                                </p>
                                                <p className="mt-1 text-xs text-ink-400">
                                                    Payments over {money(quote.document_threshold_minor)} need an invoice or contract (PDF, JPG or PNG, max 5 MB).
                                                </p>
                                                <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-sm text-ink-200 transition hover:bg-white/10">
                                                    <Paperclip className="size-4" />
                                                    <span className="truncate">{supportingDoc ? supportingDoc.name : 'Choose a file'}</span>
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        className="sr-only"
                                                        onChange={(e) => {
                                                            const f = e.target.files?.[0] ?? null;
                                                            if (f && f.size > 5 * 1024 * 1024) {
                                                                toast.error('The file is larger than 5 MB.');
                                                                return;
                                                            }
                                                            setSupportingDoc(f);
                                                        }}
                                                    />
                                                </label>
                                            </div>
                                        )}

                                        <div className="flex justify-between gap-2">
                                            <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep('details')}>
                                                Edit
                                            </Button>
                                            <Button
                                                onClick={() => setPinOpen(true)}
                                                disabled={!quote.sufficient_funds || (quote.requires_document && !supportingDoc)}
                                                icon={<ShieldCheck className="size-4" />}
                                            >
                                                Confirm with PIN
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            )}

                            {step === 'done' && result && (
                                <Card className="relative overflow-hidden p-8 text-center">
                                    <SuccessBurst pending={result.status === 'pending'} />
                                    <h2 className="mt-6 font-display text-2xl font-semibold text-white">{result.status === 'pending' ? 'Payment submitted for review' : 'Money sent'}</h2>
                                    <p className="mx-auto mt-2 max-w-md text-sm text-ink-300">
                                        {result.status === 'pending'
                                            ? `${money(result.amount_minor)} to ${result.counterparty.name} is held on your account until our team approves it. We will notify you.`
                                            : `${money(result.amount_minor)} is on its way to ${result.counterparty.name}.`}
                                    </p>
                                    <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 font-mono text-xs text-ink-200">Ref {result.reference}</p>
                                    <div className="mt-8 flex flex-wrap justify-center gap-2">
                                        <Button variant="secondary" onClick={() => navigate('/app/transactions')}>
                                            View transactions
                                        </Button>
                                        <Button onClick={reset} icon={<Send className="size-4" />}>
                                            Send another
                                        </Button>
                                    </div>
                                </Card>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Live summary */}
                <aside className="hidden lg:block">
                    <div className="sticky top-24">
                        <Card className="relative overflow-hidden p-5">
                            <div aria-hidden className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-[radial-gradient(circle,rgb(34_211_238/0.18),transparent_65%)]" />
                            <p className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">Summary</p>
                            <div className="mt-4 flex items-center gap-3">
                                <span className="grid size-11 place-items-center rounded-xl bg-white/5 font-display text-sm font-semibold text-white">
                                    {recipientName ? initials(recipientName) : <UserPlus className="size-4 text-ink-400" />}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-white">{recipientName ?? 'Choose a recipient'}</p>
                                    <p className="truncate font-mono text-xs text-ink-400">
                                        {target?.kind === 'payee' ? maskIban(target.payee.iban) || target.payee.account_number : target?.kind === 'own' ? maskIban(target.account.iban) : '—'}
                                    </p>
                                </div>
                            </div>
                            <div className="my-5 h-px bg-white/5" />
                            <dl className="space-y-2.5 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-ink-400">Amount</dt>
                                    <dd className="text-white tabular-nums">{amountMinor ? money(amountMinor) : '—'}</dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className="text-ink-400">Fee</dt>
                                    <dd className="text-white tabular-nums">{quote ? (quote.fee_minor ? money(quote.fee_minor) : 'Free') : type ? feeLabel(config.data?.payment_types.find((p) => p.value === type)?.fee) : '—'}</dd>
                                </div>
                                <div className="flex justify-between border-t border-white/5 pt-2.5">
                                    <dt className="text-ink-200">Total</dt>
                                    <dd className="font-display font-semibold text-white tabular-nums">{quote ? money(quote.total_minor) : amountMinor ? `${money(amountMinor)} + fee` : '—'}</dd>
                                </div>
                            </dl>
                            <p className="mt-5 flex items-start gap-2 text-xs text-ink-400">
                                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-aqua-300" />
                                Your PIN creates a one-time confirmation for exactly this payment. It expires in 5 minutes.
                            </p>
                        </Card>
                    </div>
                </aside>
            </div>

            <StepUpDialog
                open={pinOpen}
                scope="payment"
                title="Confirm payment"
                description={quote ? `${money(quote.total_minor)} to ${quote.recipient.name}. Enter your PIN to send.` : undefined}
                onClose={() => setPinOpen(false)}
                onConfirmed={send}
            />
        </div>
    );
}

function Stepper({ index }: { index: number }) {
    const labels = ['Recipient', 'Details', 'Review', 'Done'];
    return (
        <ol className="flex items-center gap-2 overflow-x-auto">
            {labels.map((label, i) => (
                <li key={label} className="flex items-center gap-2">
                    <span
                        className={cn(
                            'grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors',
                            i < index ? 'bg-success-500 text-ink-950' : i === index ? 'bg-brand-gradient text-white shadow-glow' : 'bg-white/5 text-ink-400',
                        )}
                    >
                        {i < index ? <Check className="size-3.5" /> : i + 1}
                    </span>
                    <span className={cn('text-sm whitespace-nowrap', i === index ? 'font-medium text-white' : 'text-ink-400')}>{label}</span>
                    {i < labels.length - 1 && (
                        <span className="relative mx-1 h-px w-8 overflow-hidden bg-white/10 sm:w-14">
                            <motion.span className="absolute inset-0 origin-left bg-brand-gradient" initial={false} animate={{ scaleX: i < index ? 1 : 0 }} transition={{ duration: 0.4 }} />
                        </span>
                    )}
                </li>
            ))}
        </ol>
    );
}

function RecipientStep({ payees, accounts, loading, onPick }: { payees?: Payee[]; accounts: Account[]; loading: boolean; onPick: (t: Target) => void }) {
    const [mode, setMode] = useState<'payee' | 'own'>('payee');
    const [search, setSearch] = useState('');
    const list = (payees ?? []).filter((p) => `${p.name} ${p.nickname ?? ''} ${p.iban ?? ''}`.toLowerCase().includes(search.toLowerCase()));

    return (
        <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs
                    value={mode}
                    onChange={setMode}
                    items={[
                        { value: 'payee', label: 'To a payee' },
                        { value: 'own', label: 'Between my accounts' },
                    ]}
                />
                {mode === 'payee' && (
                    <ButtonLink to="/app/payees?add=1" variant="outline" size="sm" icon={<UserPlus className="size-4" />}>
                        New payee
                    </ButtonLink>
                )}
            </div>

            {loading ? (
                <div className="mt-5 space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 rounded-xl" />
                    ))}
                </div>
            ) : mode === 'payee' ? (
                <>
                    {(payees?.length ?? 0) > 4 && (
                        <div className="mt-5">
                            <Input aria-label="Search payees" placeholder="Search payees" value={search} onChange={(e) => setSearch(e.target.value)} leading={<Search className="size-4" />} />
                        </div>
                    )}
                    {payees?.length === 0 ? (
                        <EmptyState
                            icon={<UserPlus className="size-6" />}
                            title="No payees yet"
                            description="Add someone once, then pay them in a few taps. New payees are checked by our team."
                            action={
                                <ButtonLink to="/app/payees?add=1" icon={<UserPlus className="size-4" />}>
                                    Add a payee
                                </ButtonLink>
                            }
                        />
                    ) : (
                        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                            {list.map((p) => {
                                const disabled = p.status !== 'active';
                                return (
                                    <li key={p.id}>
                                        <button
                                            disabled={disabled}
                                            onClick={() => onPick({ kind: 'payee', payee: p })}
                                            className="group flex w-full items-center gap-3 rounded-xl border border-white/10 p-3 text-left transition enabled:hover:border-brand-400/50 enabled:hover:bg-brand-500/5 disabled:opacity-50"
                                        >
                                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5 font-display text-sm font-semibold text-white">{initials(p.name)}</span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium text-white">{p.nickname || p.name}</span>
                                                <span className="block truncate font-mono text-xs text-ink-400">{p.iban ? maskIban(p.iban) : p.account_number}</span>
                                            </span>
                                            {p.is_internal ? <Badge tone="brand">BankTech</Badge> : disabled ? <Badge tone="warning">{p.status === 'pending' ? 'In review' : 'Rejected'}</Badge> : null}
                                            {!disabled && <ArrowRight className="size-4 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-white" />}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </>
            ) : accounts.length < 2 ? (
                <EmptyState icon={<Wallet className="size-6" />} title="You have one account" description="Transfers between your own accounts need a second account. Ask support to open one." />
            ) : (
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                    {accounts.map((a) => (
                        <li key={a.id}>
                            <button
                                onClick={() => onPick({ kind: 'own', account: a })}
                                className="group flex w-full items-center gap-3 rounded-xl border border-white/10 p-3 text-left transition hover:border-brand-400/50 hover:bg-brand-500/5"
                            >
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-200">
                                    <Wallet className="size-4" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium text-white">To {a.name}</span>
                                    <span className="block font-mono text-xs text-ink-400">{maskIban(a.iban)}</span>
                                </span>
                                <ArrowRight className="size-4 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {mode === 'payee' && (
                <p className="mt-5 text-xs text-ink-400">
                    Payees still in review cannot be paid yet. <Link to="/app/payees" className="text-brand-200 hover:text-white">Manage payees</Link>
                </p>
            )}
        </Card>
    );
}

function RecipientChip({ target, onChange }: { target: Target; onChange: () => void }) {
    const name = target.kind === 'own' ? target.account.name : target.payee.nickname || target.payee.name;
    const detail = target.kind === 'own' ? formatIban(target.account.iban) : target.payee.iban ? formatIban(target.payee.iban) : `${target.payee.account_number} · ${target.payee.bic}`;
    return (
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-gradient font-display text-sm font-semibold text-white">{initials(name)}</span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{name}</p>
                <p className="truncate font-mono text-xs text-ink-400">{detail}</p>
            </div>
            <button onClick={onChange} className="rounded-lg px-2.5 py-1 text-xs text-brand-200 hover:bg-white/5 hover:text-white">
                Change
            </button>
        </div>
    );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2.5">
            <dt className="text-ink-400">{label}</dt>
            <dd className="text-right text-ink-100">{value ?? '—'}</dd>
        </div>
    );
}

function ErrorNote({ message }: { message: string }) {
    return (
        <p className="flex gap-2 rounded-xl bg-danger-500/10 px-3 py-2.5 text-sm text-danger-400" role="alert">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {message}
        </p>
    );
}

/** Check mark that draws itself, with a ring of particles. */
function SuccessBurst({ pending }: { pending: boolean }) {
    return (
        <div className="relative mx-auto size-24">
            {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i / 12) * Math.PI * 2;
                return (
                    <motion.span
                        key={i}
                        className={cn('absolute top-1/2 left-1/2 size-1.5 rounded-full', i % 2 ? 'bg-aqua-300' : 'bg-brand-300')}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ x: Math.cos(angle) * 70, y: Math.sin(angle) * 70, opacity: 0, scale: 0.4 }}
                        transition={{ duration: 0.9, delay: 0.25, ease: 'easeOut' }}
                    />
                );
            })}
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12, stiffness: 180 }}
                className={cn('grid size-24 place-items-center rounded-full', pending ? 'bg-warning-400/15 text-warning-400' : 'bg-success-500/15 text-success-400')}
            >
                {pending ? (
                    <Clock className="size-11" />
                ) : (
                    <svg viewBox="0 0 24 24" className="size-12" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.2 }} />
                    </svg>
                )}
            </motion.div>
        </div>
    );
}
