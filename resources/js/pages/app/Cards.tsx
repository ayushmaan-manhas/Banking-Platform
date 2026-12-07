import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Ban, CreditCard, Eye, EyeOff, Globe, Nfc, Package, Plus, Snowflake, Sun, Truck, XCircle } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useAppConfig } from '@/lib/queries';
import type { Account, Card as BankCard, CardDetails } from '@/lib/types';
import { cn, formatDate, minorToInput, money, toMinor } from '@/lib/utils';
import { Card, CardBody, CardHeader, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Switch } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/Badge';
import { BankCardFace, DESIGN_TONE } from '@/components/marketing/BankCard';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { CopyButton } from '@/components/app/CopyButton';
import { MirrorCard } from '@/components/app/MirrorCard';
import { StepUpDialog } from '@/components/app/StepUpDialog';

const DESIGNS: { value: BankCard['design']; label: string }[] = [
    { value: 'aurora', label: 'Aurora' },
    { value: 'midnight', label: 'Midnight' },
    { value: 'glacier', label: 'Glacier' },
    { value: 'sunset', label: 'Sunset' },
];

const OPEN: BankCard['status'][] = ['requested', 'shipped', 'active', 'frozen'];

export default function Cards() {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [requesting, setRequesting] = useState(false);

    const cards = useQuery({
        queryKey: ['cards'],
        queryFn: async () => (await api.get<{ data: BankCard[] }>('/cards')).data.data,
    });

    const list = cards.data ?? [];
    const visible = list.filter((c) => OPEN.includes(c.status));
    const history = list.filter((c) => !OPEN.includes(c.status));
    const selected = list.find((c) => c.id === selectedId) ?? visible[0] ?? null;

    return (
        <div>
            <PageHeader
                eyebrow="Cards"
                title="Your cards"
                description="Virtual cards work the moment they are approved. Physical cards are posted and activated with the last 4 digits printed on them."
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setRequesting(true)} disabled={visible.length >= 3}>
                        Request a card
                    </Button>
                }
            />

            {cards.isLoading ? (
                <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
                    <Skeleton className="aspect-[1.586/1] rounded-[22px]" />
                    <Skeleton className="h-96 rounded-2xl" />
                </div>
            ) : visible.length === 0 ? (
                <Card>
                    <EmptyState
                        icon={<CreditCard className="size-6" />}
                        title="No cards yet"
                        description="Request a free virtual card for online shopping, or a physical card for everyday use."
                        action={
                            <Button icon={<Plus className="size-4" />} onClick={() => setRequesting(true)}>
                                Request a card
                            </Button>
                        }
                    />
                </Card>
            ) : (
                <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
                    <div>
                        <AnimatePresence mode="wait">
                            {selected && (
                                <motion.div key={selected.id} initial={{ opacity: 0, rotateY: -25, x: -30 }} animate={{ opacity: 1, rotateY: 0, x: 0 }} exit={{ opacity: 0, rotateY: 25, x: 30 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                                    <MirrorCard
                                        className="mx-auto max-w-md"
                                        holder={selected.cardholder_name}
                                        last4={selected.last4 ?? '••••'}
                                        expiry={selected.expiry ?? '••/••'}
                                        label={`${selected.type} debit`}
                                        tone={DESIGN_TONE[selected.design] ?? 'violet'}
                                        frozen={selected.status === 'frozen'}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {visible.length > 1 && (
                            <div className="relative z-10 mt-28 flex flex-wrap justify-center gap-3 sm:mt-36">
                                {visible.map((c) => (
                                    <button
                                        key={c.id}
                                        onClick={() => setSelectedId(c.id)}
                                        aria-label={`Show ${c.type} card ${c.last4 ?? ''}`}
                                        aria-pressed={selected?.id === c.id}
                                        className={cn('w-28 rounded-2xl p-1 transition', selected?.id === c.id ? 'ring-2 ring-brand-400' : 'opacity-60 hover:opacity-100')}
                                    >
                                        <BankCardFace size="sm" holder="" last4={c.last4 ?? '••••'} expiry="" label={c.type} tone={DESIGN_TONE[c.design] ?? 'violet'} frozen={c.status === 'frozen'} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {selected && <CardPanel card={selected} />}
                </div>
            )}

            {history.length > 0 && (
                <Card className="mt-10">
                    <CardHeader title="Past cards" description="Cancelled, blocked and declined cards" />
                    <ul className="divide-y divide-white/5">
                        {history.map((c) => (
                            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
                                <div className="flex items-center gap-3">
                                    <CreditCard className="size-4 text-ink-400" />
                                    <span className="text-sm text-ink-200 capitalize">
                                        {c.type} card {c.last4 ? `•••• ${c.last4}` : ''}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3">
                                    {c.decision_reason && <span className="max-w-xs truncate text-xs text-ink-400">{c.decision_reason}</span>}
                                    <StatusBadge status={c.status} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}

            <RequestCardDialog open={requesting} onClose={() => setRequesting(false)} />
        </div>
    );
}

function CardPanel({ card }: { card: BankCard }) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const config = useAppConfig();
    const [revealOpen, setRevealOpen] = useState(false);
    const [details, setDetails] = useState<CardDetails | null>(null);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [limit, setLimit] = useState(minorToInput(card.daily_limit_minor));
    const [last4, setLast4] = useState('');
    const [confirmCancel, setConfirmCancel] = useState(false);

    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['cards'] });

    useEffect(() => {
        setDetails(null);
        setLimit(minorToInput(card.daily_limit_minor));
        setLast4('');
    }, [card.id, card.daily_limit_minor]);

    // Card details hide themselves after 30 s.
    useEffect(() => {
        if (!details) return;
        setSecondsLeft(30);
        const id = setInterval(() => {
            setSecondsLeft((s) => {
                if (s <= 1) {
                    setDetails(null);
                    return 0;
                }
                return s - 1;
            });
        }, 1000);
        return () => clearInterval(id);
    }, [details]);

    const action = useMutation({
        mutationFn: async ({ path, body }: { path: string; body?: object }) => (await api.post(`/cards/${card.id}/${path}`, body)).data,
        onSuccess: (_, v) => {
            const messages: Record<string, string> = {
                freeze: 'Card frozen. Payments are declined until you unfreeze it.',
                unfreeze: 'Card unfrozen',
                activate: 'Card activated. Enjoy!',
                cancel: 'Card request cancelled',
            };
            toast.success(messages[v.path] ?? 'Done');
            refresh();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });

    const settings = useMutation({
        mutationFn: async (body: Partial<Pick<BankCard, 'online_payments' | 'contactless' | 'daily_limit_minor'>>) => (await api.patch(`/cards/${card.id}`, body)).data,
        onSuccess: () => {
            toast.success('Card settings saved');
            refresh();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });

    const maxLimit = config.data?.limits.max_card_daily_limit_minor ?? 1000000;
    const limitMinor = toMinor(limit);
    const limitError = limit && (limitMinor === null || limitMinor < 1000 || limitMinor > maxLimit) ? `Between ${money(1000)} and ${money(maxLimit)}.` : undefined;
    const usable = card.status === 'active' || card.status === 'frozen';

    return (
        <Card>
            <CardHeader
                title={<span className="capitalize">{card.type} card</span>}
                description={card.account ? `Linked to ${card.account.name}` : undefined}
                actions={<StatusBadge status={card.status} />}
            />
            <CardBody className="space-y-6">
                {card.status === 'requested' && (
                    <div className="flex gap-3 rounded-xl bg-warning-400/10 p-4 text-sm text-warning-400">
                        <Package className="mt-0.5 size-5 shrink-0" />
                        <div>
                            <p className="font-medium">Waiting for approval</p>
                            <p className="mt-0.5 text-xs opacity-90">Requested {formatDate(card.requested_at)}. Our team issues it, usually within a day.</p>
                            <button onClick={() => setConfirmCancel(true)} className="mt-2 text-xs underline underline-offset-2 hover:text-white">
                                Cancel request
                            </button>
                        </div>
                    </div>
                )}

                {card.status === 'shipped' && (
                    <form
                        className="rounded-xl border border-aqua-400/20 bg-aqua-400/5 p-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            action.mutate({ path: 'activate', body: { last4 } });
                        }}
                    >
                        <p className="flex items-center gap-2 text-sm font-medium text-white">
                            <Truck className="size-4 text-aqua-300" /> Your card is on its way
                        </p>
                        <p className="mt-1 text-xs text-ink-300">When it arrives, enter the last 4 digits printed on the front to activate it.</p>
                        <div className="mt-3 flex gap-2">
                            <Input
                                aria-label="Last 4 digits"
                                inputMode="numeric"
                                maxLength={4}
                                placeholder="••••"
                                value={last4}
                                onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                                className="w-28 text-center font-mono tracking-[0.3em]"
                            />
                            <Button type="submit" disabled={last4.length !== 4} loading={action.isPending}>
                                Activate
                            </Button>
                        </div>
                    </form>
                )}

                {usable && (
                    <>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            <ActionTile
                                icon={card.status === 'frozen' ? Sun : Snowflake}
                                label={card.status === 'frozen' ? 'Unfreeze' : 'Freeze'}
                                onClick={() => action.mutate({ path: card.status === 'frozen' ? 'unfreeze' : 'freeze' })}
                                busy={action.isPending}
                                tone={card.status === 'frozen' ? 'success' : 'info'}
                            />
                            <ActionTile
                                icon={details ? EyeOff : Eye}
                                label={details ? 'Hide details' : 'Show details'}
                                onClick={() => (details ? setDetails(null) : setRevealOpen(true))}
                                disabled={card.status !== 'active'}
                            />
                            <ActionTile icon={Ban} label="Lost or stolen?" onClick={() => navigate('/app/support?category=card')} tone="danger" />
                        </div>

                        <AnimatePresence>
                            {details && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="overflow-hidden"
                                >
                                    <div className="rounded-xl border border-brand-400/30 bg-brand-500/5 p-4">
                                        <div className="mb-3 flex items-center justify-between text-xs">
                                            <span className="text-brand-200">Sensitive: do not share your card details</span>
                                            <span className="text-ink-400 tabular-nums">Hides in {secondsLeft}s</span>
                                        </div>
                                        <dl className="grid grid-cols-2 gap-3 text-sm">
                                            <div className="col-span-2">
                                                <dt className="text-xs text-ink-400">Card number</dt>
                                                <dd className="flex items-center gap-1 font-mono text-lg tracking-wider text-white">
                                                    {details.pan.replace(/(.{4})/g, '$1 ').trim()}
                                                    <CopyButton value={details.pan} label="Card number copied" />
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-xs text-ink-400">Expiry</dt>
                                                <dd className="font-mono text-white">
                                                    {String(details.expiry_month).padStart(2, '0')}/{String(details.expiry_year).slice(-2)}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-xs text-ink-400">CVV</dt>
                                                <dd className="flex items-center gap-1 font-mono text-white">
                                                    {details.cvv}
                                                    <CopyButton value={details.cvv} label="CVV copied" />
                                                </dd>
                                            </div>
                                        </dl>
                                        <motion.div className="mt-3 h-0.5 origin-left rounded-full bg-brand-gradient" initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: 30, ease: 'linear' }} />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="space-y-4">
                            <p className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">Controls</p>
                            <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-3 text-sm text-ink-200">
                                    <Globe className="size-4 text-ink-400" /> Online payments
                                </span>
                                <Switch checked={card.online_payments} disabled={settings.isPending} onChange={(v) => settings.mutate({ online_payments: v })} />
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-3 text-sm text-ink-200">
                                    <Nfc className="size-4 text-ink-400" /> Contactless
                                </span>
                                <Switch checked={card.contactless} disabled={settings.isPending || card.type === 'virtual'} onChange={(v) => settings.mutate({ contactless: v })} />
                            </div>
                            <form
                                className="flex items-end gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (limitMinor && !limitError) settings.mutate({ daily_limit_minor: limitMinor });
                                }}
                            >
                                <Input
                                    label="Daily spending limit"
                                    inputMode="decimal"
                                    value={limit}
                                    onChange={(e) => setLimit(e.target.value.replace(/[^\d.,]/g, ''))}
                                    leading={<span className="text-sm">€</span>}
                                    error={limitError}
                                    hint={`Up to ${money(maxLimit)} per day`}
                                    wrapperClassName="flex-1"
                                />
                                <Button type="submit" variant="secondary" disabled={!!limitError || limitMinor === card.daily_limit_minor} loading={settings.isPending} className="mb-[22px]">
                                    Save
                                </Button>
                            </form>
                        </div>
                    </>
                )}

                <dl className="grid grid-cols-2 gap-3 border-t border-white/5 pt-5 text-xs">
                    <div>
                        <dt className="text-ink-400">Network</dt>
                        <dd className="mt-0.5 text-ink-100 capitalize">{card.network}</dd>
                    </div>
                    <div>
                        <dt className="text-ink-400">Design</dt>
                        <dd className="mt-0.5 text-ink-100 capitalize">{card.design}</dd>
                    </div>
                    <div>
                        <dt className="text-ink-400">Requested</dt>
                        <dd className="mt-0.5 text-ink-100">{formatDate(card.requested_at, false)}</dd>
                    </div>
                    <div>
                        <dt className="text-ink-400">Issued</dt>
                        <dd className="mt-0.5 text-ink-100">{formatDate(card.issued_at, false)}</dd>
                    </div>
                </dl>
            </CardBody>

            <StepUpDialog
                open={revealOpen}
                scope="card_reveal"
                title="Show card details"
                description="Enter your PIN to see the full card number and CVV for 30 seconds."
                onClose={() => setRevealOpen(false)}
                onConfirmed={async (token) => {
                    const res = await api.post<{ data: CardDetails }>(`/cards/${card.id}/reveal`, {}, { headers: { 'X-Action-Token': token } });
                    setRevealOpen(false);
                    setDetails(res.data.data);
                }}
            />

            <ConfirmDialog
                open={confirmCancel}
                title="Cancel card request?"
                confirmLabel="Cancel request"
                tone="danger"
                onClose={() => setConfirmCancel(false)}
                onConfirm={() => action.mutateAsync({ path: 'cancel' })}
            />
        </Card>
    );
}

function ActionTile({
    icon: Icon,
    label,
    onClick,
    disabled,
    busy,
    tone = 'neutral',
}: {
    icon: typeof Snowflake;
    label: string;
    onClick: () => void;
    disabled?: boolean;
    busy?: boolean;
    tone?: 'neutral' | 'info' | 'success' | 'danger';
}) {
    const tones = {
        neutral: 'text-ink-100',
        info: 'text-aqua-300',
        success: 'text-success-400',
        danger: 'text-danger-400',
    };
    return (
        <button
            onClick={onClick}
            disabled={disabled || busy}
            className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-4 text-xs font-medium transition hover:border-white/25 hover:bg-white/5 disabled:opacity-40"
        >
            <Icon className={cn('size-5', tones[tone])} />
            <span className="text-ink-200">{label}</span>
        </button>
    );
}

function RequestCardDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [type, setType] = useState<'virtual' | 'physical'>('virtual');
    const [design, setDesign] = useState<BankCard['design']>('aurora');
    const [accountId, setAccountId] = useState('');

    const accounts = useQuery({
        queryKey: ['accounts'],
        queryFn: async () => (await api.get<{ data: Account[] }>('/accounts')).data.data,
        enabled: open,
    });
    const active = (accounts.data ?? []).filter((a) => a.status === 'active');

    useEffect(() => {
        if (open && !accountId && active[0]) setAccountId(active[0].id);
    }, [open, active, accountId]);

    const request = useMutation({
        mutationFn: async () => (await api.post('/cards', { account_id: accountId, type, design })).data,
        onSuccess: () => {
            toast.success('Card requested. We will notify you when it is issued.');
            void queryClient.invalidateQueries({ queryKey: ['cards'] });
            onClose();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Request a card"
            size="lg"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={() => request.mutate()} loading={request.isPending} disabled={!accountId}>
                        Request {type} card
                    </Button>
                </>
            }
        >
            <div className="grid gap-6 sm:grid-cols-[1fr_1fr] sm:items-start">
                <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-2">
                        {(['virtual', 'physical'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => setType(t)}
                                aria-pressed={type === t}
                                className={cn('rounded-xl border p-3 text-left transition', type === t ? 'border-brand-400/60 bg-brand-500/10' : 'border-white/10 hover:border-white/25')}
                            >
                                <span className="flex items-center gap-2 text-sm font-medium text-white capitalize">
                                    {t === 'virtual' ? <CreditCard className="size-4" /> : <Truck className="size-4" />} {t}
                                </span>
                                <span className="mt-1 block text-xs text-ink-400">{t === 'virtual' ? 'Ready once approved' : 'Posted to your address'}</span>
                            </button>
                        ))}
                    </div>
                    <Select
                        label="Pay from account"
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        options={active.map((a) => ({ value: a.id, label: `${a.name} · ${money(a.available_minor)}` }))}
                    />
                    <div>
                        <p className="mb-2 text-[13px] font-medium text-ink-200">Design</p>
                        <div className="grid grid-cols-4 gap-2">
                            {DESIGNS.map((d) => (
                                <button
                                    key={d.value}
                                    type="button"
                                    onClick={() => setDesign(d.value)}
                                    aria-label={d.label}
                                    aria-pressed={design === d.value}
                                    className={cn('rounded-xl p-0.5 transition', design === d.value ? 'ring-2 ring-brand-400' : 'opacity-70 hover:opacity-100')}
                                >
                                    <BankCardFace size="sm" holder="" last4="" expiry="" label="" tone={DESIGN_TONE[d.value]} className="rounded-lg p-1 [&_*]:invisible" />
                                </button>
                            ))}
                        </div>
                    </div>
                    <p className="flex items-center gap-2 text-xs text-ink-400">
                        <XCircle className="size-3.5" /> Up to 3 cards at a time, including pending requests.
                    </p>
                </div>
                <motion.div key={`${design}-${type}`} initial={{ opacity: 0, y: 10, rotateX: 20 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: 0.4 }}>
                    <BankCardFace holder="Your name" last4="••••" expiry="••/••" label={`${type} debit`} tone={DESIGN_TONE[design]} />
                </motion.div>
            </div>
        </Modal>
    );
}
