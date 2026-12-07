import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Building2, CheckCircle2, Clock, Loader2, Pencil, Search, Send, Trash2, User, UserPlus, XCircle } from 'lucide-react';
import { api, errorStatus, fieldErrors } from '@/lib/api';
import { useCountries } from '@/lib/queries';
import type { Payee } from '@/lib/types';
import { cn, formatDate, formatIban, initials } from '@/lib/utils';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { CopyButton } from '@/components/app/CopyButton';
import { StepUpDialog } from '@/components/app/StepUpDialog';

type Lookup = { iban: string; valid: boolean; country: string | null; country_name: string | null; sepa: boolean; banktech: boolean };

export default function Payees() {
    const [params, setParams] = useSearchParams();
    const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'rejected'>('all');
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<Payee | null>(null);
    const [deleting, setDeleting] = useState<Payee | null>(null);
    const queryClient = useQueryClient();
    const adding = params.get('add') === '1';

    const payees = useQuery({
        queryKey: ['payees'],
        queryFn: async () => (await api.get<{ data: Payee[] }>('/payees')).data.data,
    });

    const remove = useMutation({
        mutationFn: (id: string) => api.delete(`/payees/${id}`),
        onSuccess: () => {
            toast.success('Payee removed');
            void queryClient.invalidateQueries({ queryKey: ['payees'] });
        },
    });

    const all = payees.data ?? [];
    const count = (s: Payee['status']) => all.filter((p) => p.status === s).length;
    const list = all
        .filter((p) => filter === 'all' || p.status === filter)
        .filter((p) => `${p.name} ${p.nickname ?? ''} ${p.iban ?? ''} ${p.account_number ?? ''}`.toLowerCase().includes(search.toLowerCase()));

    const setAdding = (open: boolean) => {
        const next = new URLSearchParams(params);
        if (open) next.set('add', '1');
        else next.delete('add');
        setParams(next, { replace: true });
    };

    return (
        <div>
            <PageHeader
                eyebrow="Payments"
                title="Payees"
                description="People and companies you pay. New payees are checked by our team before the first payment: it stops an account-takeover attacker from adding their own IBAN."
                actions={
                    <Button icon={<UserPlus className="size-4" />} onClick={() => setAdding(true)}>
                        Add payee
                    </Button>
                }
            />

            <div className="mb-5 flex flex-wrap items-center gap-3">
                <Tabs
                    value={filter}
                    onChange={setFilter}
                    items={[
                        { value: 'all', label: 'All', count: all.length },
                        { value: 'active', label: 'Active', count: count('active') },
                        { value: 'pending', label: 'In review', count: count('pending') },
                        { value: 'rejected', label: 'Rejected', count: count('rejected') },
                    ]}
                />
                <div className="min-w-48 flex-1 sm:max-w-xs">
                    <Input aria-label="Search payees" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} leading={<Search className="size-4" />} />
                </div>
            </div>

            {payees.isLoading ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-44 rounded-2xl" />
                    ))}
                </div>
            ) : list.length === 0 ? (
                <Card>
                    <EmptyState
                        icon={<UserPlus className="size-6" />}
                        title={all.length ? 'No payees match' : 'No payees yet'}
                        description={all.length ? 'Try another filter or search.' : 'Add someone once and pay them in a few taps.'}
                        action={
                            !all.length && (
                                <Button icon={<UserPlus className="size-4" />} onClick={() => setAdding(true)}>
                                    Add your first payee
                                </Button>
                            )
                        }
                    />
                </Card>
            ) : (
                <motion.div layout className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <AnimatePresence>
                        {list.map((p) => (
                            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                                <PayeeCard payee={p} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </motion.div>
            )}

            <AddPayeeDialog open={adding} onClose={() => setAdding(false)} />
            <EditPayeeDialog payee={editing} onClose={() => setEditing(null)} />
            <ConfirmDialog
                open={!!deleting}
                title={`Remove ${deleting?.nickname || deleting?.name}?`}
                description="Past payments keep their details. To pay this person again you would add them as a new payee (and it is reviewed again)."
                confirmLabel="Remove payee"
                tone="danger"
                onClose={() => setDeleting(null)}
                onConfirm={() => deleting && remove.mutateAsync(deleting.id)}
            />
        </div>
    );
}

function PayeeCard({ payee: p, onEdit, onDelete }: { payee: Payee; onEdit: () => void; onDelete: () => void }) {
    return (
        <Card className="group relative flex h-full flex-col overflow-hidden p-5">
            <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-brand-500/30 to-aqua-400/10 font-display text-sm font-semibold text-white">
                    {initials(p.name)}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-white">{p.nickname || p.name}</p>
                    {p.nickname && <p className="truncate text-xs text-ink-400">{p.name}</p>}
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <StatusBadge status={p.status === 'pending' ? 'pending_review' : p.status} />
                        {p.is_internal && <Badge tone="brand">BankTech</Badge>}
                        {!p.is_internal && <Badge tone="neutral">{p.is_sepa ? 'SEPA' : 'International'}</Badge>}
                    </div>
                </div>
                <div className="flex opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                    <button onClick={onEdit} className="rounded-lg p-2 text-ink-300 hover:bg-white/5 hover:text-white" aria-label={`Edit ${p.name}`}>
                        <Pencil className="size-4" />
                    </button>
                    <button onClick={onDelete} className="rounded-lg p-2 text-ink-300 hover:bg-danger-500/10 hover:text-danger-400" aria-label={`Remove ${p.name}`}>
                        <Trash2 className="size-4" />
                    </button>
                </div>
            </div>

            <dl className="mt-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-400">{p.iban ? 'IBAN' : 'Account'}</dt>
                    <dd className="flex items-center gap-1 font-mono text-ink-200">
                        {p.iban ? formatIban(p.iban) : p.account_number}
                        <CopyButton value={p.iban ?? p.account_number ?? ''} className="size-6" />
                    </dd>
                </div>
                {p.bic && (
                    <div className="flex justify-between gap-2">
                        <dt className="text-ink-400">BIC</dt>
                        <dd className="font-mono text-ink-200">{p.bic}</dd>
                    </div>
                )}
                <div className="flex justify-between gap-2">
                    <dt className="text-ink-400">Country</dt>
                    <dd className="text-ink-200">{p.country_name}</dd>
                </div>
            </dl>

            {p.status === 'rejected' && p.rejection_reason && <p className="mt-3 rounded-lg bg-danger-500/10 px-2.5 py-1.5 text-xs text-danger-400">{p.rejection_reason}</p>}
            {p.status === 'pending' && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-warning-400">
                    <Clock className="size-3.5" /> Added {formatDate(p.created_at, false)} · usually reviewed within a day
                </p>
            )}

            <div className="mt-auto pt-4">
                {p.status === 'active' && (
                    <Link
                        to={`/app/send?payee=${p.id}`}
                        className="flex items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-sm font-medium text-white transition hover:border-brand-400/50 hover:bg-brand-500/10"
                    >
                        <Send className="size-4" /> Send money
                    </Link>
                )}
            </div>
        </Card>
    );
}

function useIbanLookup(iban: string) {
    const compact = iban.replace(/\s+/g, '').toUpperCase();
    const [debounced, setDebounced] = useState(compact);
    useEffect(() => {
        const id = setTimeout(() => setDebounced(compact), 400);
        return () => clearTimeout(id);
    }, [compact]);

    return useQuery({
        queryKey: ['iban-lookup', debounced],
        queryFn: async () => (await api.get<Lookup>('/payees/lookup', { params: { iban: debounced } })).data,
        enabled: debounced.length >= 15,
        staleTime: Infinity,
    });
}

function AddPayeeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const queryClient = useQueryClient();
    const countries = useCountries();
    const [format, setFormat] = useState<'iban' | 'local'>('iban');
    const [form, setForm] = useState({ type: 'individual', name: '', nickname: '', iban: '', account_number: '', bic: '', country: '', email: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [pinOpen, setPinOpen] = useState(false);
    const lookup = useIbanLookup(format === 'iban' ? form.iban : '');

    useEffect(() => {
        if (open) {
            setForm({ type: 'individual', name: '', nickname: '', iban: '', account_number: '', bic: '', country: '', email: '' });
            setErrors({});
            setFormat('iban');
        }
    }, [open]);

    const set = (k: keyof typeof form) => (e: { target: { value: string } }) => {
        setForm((f) => ({ ...f, [k]: e.target.value }));
        setErrors((er) => ({ ...er, [k]: '' }));
    };

    const nonIbanCountries = (countries.data ?? []).filter((c) => c.iban_length === null);
    const look = lookup.data;
    const ibanReady = format === 'iban' ? !!look?.valid : !!form.account_number && !!form.bic && !!form.country;
    const canSubmit = form.name.trim().length >= 2 && ibanReady;

    const payload = () => ({
        type: form.type,
        name: form.name.trim(),
        nickname: form.nickname.trim() || null,
        email: form.email.trim() || null,
        ...(format === 'iban'
            ? { iban: form.iban, bic: form.bic.trim() || null }
            : { account_number: form.account_number.trim(), bic: form.bic.trim(), country: form.country }),
    });

    const save = async (actionToken: string) => {
        try {
            const res = await api.post<{ data: Payee }>('/payees', payload(), { headers: { 'X-Action-Token': actionToken } });
            setPinOpen(false);
            onClose();
            void queryClient.invalidateQueries({ queryKey: ['payees'] });
            toast.success(res.data.data.status === 'active' ? `${res.data.data.name} added. You can pay them now.` : `${res.data.data.name} added and sent for review.`);
        } catch (e) {
            // Form problems belong on the form, not in the PIN dialog.
            if (errorStatus(e) === 422) {
                setErrors(fieldErrors(e));
                setPinOpen(false);
                return;
            }
            throw e;
        }
    };

    return (
        <>
            <Modal
                open={open && !pinOpen}
                onClose={onClose}
                title="Add a payee"
                description="Bank details are checked as you type."
                size="lg"
                footer={
                    <>
                        <Button variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button onClick={() => setPinOpen(true)} disabled={!canSubmit}>
                            Continue
                        </Button>
                    </>
                }
            >
                <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-2">
                        {(['individual', 'business'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, type: t }))}
                                aria-pressed={form.type === t}
                                className={cn(
                                    'flex items-center gap-2 rounded-xl border p-3 text-sm transition',
                                    form.type === t ? 'border-brand-400/60 bg-brand-500/10 text-white' : 'border-white/10 text-ink-300 hover:border-white/25',
                                )}
                            >
                                {t === 'individual' ? <User className="size-4" /> : <Building2 className="size-4" />}
                                {t === 'individual' ? 'Person' : 'Company'}
                            </button>
                        ))}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input label={form.type === 'business' ? 'Company name' : 'Full name'} required value={form.name} onChange={set('name')} error={errors.name} maxLength={140} />
                        <Input label="Nickname" value={form.nickname} onChange={set('nickname')} error={errors.nickname} maxLength={60} hint="Only you see this" />
                    </div>

                    <Tabs
                        value={format}
                        onChange={setFormat}
                        items={[
                            { value: 'iban', label: 'IBAN' },
                            { value: 'local', label: 'Account number + BIC' },
                        ]}
                    />

                    {format === 'iban' ? (
                        <div className="space-y-4">
                            <Input
                                label="IBAN"
                                required
                                value={form.iban}
                                onChange={(e) => {
                                    const v = e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '');
                                    setForm((f) => ({ ...f, iban: v }));
                                    setErrors((er) => ({ ...er, iban: '' }));
                                }}
                                placeholder="DE89 3704 0044 0532 0130 00"
                                className="font-mono"
                                error={errors.iban || (look && !look.valid ? 'This IBAN is not valid. Check for typos.' : undefined)}
                                trailing={
                                    lookup.isFetching ? (
                                        <Loader2 className="size-4 animate-spin" />
                                    ) : look?.valid ? (
                                        <CheckCircle2 className="size-4 text-success-400" />
                                    ) : look ? (
                                        <XCircle className="size-4 text-danger-400" />
                                    ) : undefined
                                }
                            />
                            <AnimatePresence>
                                {look?.valid && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                                        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-success-500/10 px-3 py-2.5 text-xs text-success-400">
                                            <CheckCircle2 className="size-4" /> Valid IBAN · {look.country_name}
                                            <Badge tone={look.sepa ? 'info' : 'neutral'}>{look.sepa ? 'SEPA zone' : 'Outside SEPA'}</Badge>
                                            {look.banktech && <Badge tone="brand">BankTech customer · instant & free</Badge>}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            <Input
                                label="BIC / SWIFT"
                                value={form.bic}
                                onChange={(e) => setForm((f) => ({ ...f, bic: e.target.value.toUpperCase().replace(/\s/g, '') }))}
                                error={errors.bic}
                                className="font-mono"
                                placeholder="DEUTDEFF"
                                hint={look?.valid && !look.sepa ? 'Needed for international (SWIFT) payments outside the SEPA zone.' : 'Optional inside the SEPA zone.'}
                            />
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Select
                                label="Country"
                                required
                                value={form.country}
                                onChange={set('country')}
                                placeholder="Choose a country"
                                error={errors.country}
                                options={nonIbanCountries.map((c) => ({ value: c.code, label: c.name }))}
                                wrapperClassName="sm:col-span-2"
                                hint="For countries that do not use IBANs (USA, Japan, India ...). Paid by SWIFT."
                            />
                            <Input label="Account number" required value={form.account_number} onChange={set('account_number')} error={errors.account_number} className="font-mono" />
                            <Input
                                label="BIC / SWIFT"
                                required
                                value={form.bic}
                                onChange={(e) => setForm((f) => ({ ...f, bic: e.target.value.toUpperCase().replace(/\s/g, '') }))}
                                error={errors.bic}
                                className="font-mono"
                                placeholder="CHASUS33"
                            />
                        </div>
                    )}

                    <Input label="Email (optional)" type="email" value={form.email} onChange={set('email')} error={errors.email} hint="For your own reference" />
                </div>
            </Modal>

            <StepUpDialog
                open={pinOpen}
                scope="payee"
                title="Confirm new payee"
                description={`Adding ${form.name || 'this payee'}. Enter your PIN to confirm.`}
                onClose={() => setPinOpen(false)}
                onConfirmed={save}
            />
        </>
    );
}

function EditPayeeDialog({ payee, onClose }: { payee: Payee | null; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [nickname, setNickname] = useState('');
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (payee) {
            setNickname(payee.nickname ?? '');
            setEmail(payee.email ?? '');
            setErrors({});
        }
    }, [payee]);

    const save = useMutation({
        mutationFn: () => api.patch(`/payees/${payee!.id}`, { nickname: nickname.trim() || null, email: email.trim() || null }),
        onSuccess: () => {
            toast.success('Payee updated');
            void queryClient.invalidateQueries({ queryKey: ['payees'] });
            onClose();
        },
        onError: (e) => setErrors(fieldErrors(e)),
    });

    return (
        <Modal
            open={!!payee}
            onClose={onClose}
            title={`Edit ${payee?.name ?? ''}`}
            description="Bank details cannot be changed: a different account means a new payee, which is reviewed again."
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={() => save.mutate()} loading={save.isPending}>
                        Save
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <Input label="Nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={60} error={errors.nickname} />
                <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
            </div>
        </Modal>
    );
}
