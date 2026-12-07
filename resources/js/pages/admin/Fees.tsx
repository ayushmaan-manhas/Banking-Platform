import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Calculator, Percent, Save, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { cn, formatDate, minorToInput, money, toMinor } from '@/lib/utils';
import { Card, CardBody, CardHeader, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Switch } from '@/components/ui/Field';
import { TYPE_LABEL, useAdminRefresh } from '@/components/admin/common';
import type { BankSettings, FeeRule } from '@/components/admin/types';

/** Mirrors App\Services\Banking\FeeService: flat + amount·bp/10 000 (half-up), clamped. Integers only. */
function feeFor(rule: { flat_minor: number; percent_bp: number; min_minor: number | null; max_minor: number | null }, amount: number): number {
    let fee = rule.flat_minor + Math.floor((amount * rule.percent_bp + 5000) / 10000);
    if (rule.min_minor !== null) fee = Math.max(fee, rule.min_minor);
    if (rule.max_minor !== null) fee = Math.min(fee, rule.max_minor);
    return fee;
}

const SAMPLES = [10_000, 100_000, 1_000_000]; // €100, €1,000, €10,000

export default function Fees() {
    const fees = useQuery({
        queryKey: ['admin', 'fees'],
        queryFn: async () => (await api.get<{ data: FeeRule[] }>('/admin/fees')).data.data,
    });
    const settings = useQuery({
        queryKey: ['admin', 'settings'],
        queryFn: async () => (await api.get<{ data: BankSettings }>('/admin/settings')).data.data,
    });

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuration"
                title="Fees & limits"
                description="The customer pays the fee on top of the amount. Every change is written to the audit log with its before and after values."
            />

            <Card>
                <CardHeader title="Fee table" description="fee = flat + amount × percentage, rounded half-up, then clamped to min / max. All maths in integer cents." />
                <div className="divide-y divide-white/5">
                    {fees.isLoading && (
                        <div className="space-y-3 p-6">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-20 w-full" />
                            ))}
                        </div>
                    )}
                    {fees.data?.map((rule, i) => <FeeRow key={rule.id} rule={rule} index={i} />)}
                </div>
            </Card>

            {settings.isLoading || !settings.data ? <Skeleton className="h-96 w-full rounded-2xl" /> : <SettingsForm initial={settings.data} />}
        </div>
    );
}

function FeeRow({ rule, index }: { rule: FeeRule; index: number }) {
    const refresh = useAdminRefresh();
    const initial = useMemo(
        () => ({ flat: minorToInput(rule.flat_minor), percent: String(rule.percent_bp / 100), min: minorToInput(rule.min_minor), max: minorToInput(rule.max_minor) }),
        [rule],
    );
    const [form, setForm] = useState(initial);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);

    useEffect(() => setForm(initial), [initial]);

    const parsed = {
        flat_minor: toMinor(form.flat || '0'),
        percent_bp: /^\d+([.,]\d{1,2})?$/.test(form.percent.trim() || '0') ? Math.round(Number((form.percent.trim() || '0').replace(',', '.')) * 100) : null,
        min_minor: form.min.trim() ? toMinor(form.min) : null,
        max_minor: form.max.trim() ? toMinor(form.max) : null,
    };
    const valid = parsed.flat_minor !== null && parsed.percent_bp !== null && (!form.min.trim() || parsed.min_minor !== null) && (!form.max.trim() || parsed.max_minor !== null);
    const dirty = JSON.stringify(form) !== JSON.stringify(initial);
    const preview = valid ? { flat_minor: parsed.flat_minor!, percent_bp: parsed.percent_bp!, min_minor: parsed.min_minor, max_minor: parsed.max_minor } : null;

    const save = async () => {
        if (!preview) return;
        setBusy(true);
        setErrors({});
        try {
            await api.put(`/admin/fees/${rule.transaction_type}`, preview);
            toast.success(`${TYPE_LABEL[rule.transaction_type] ?? rule.transaction_type} fee updated`);
            await refresh();
        } catch (e) {
            const f = fieldErrors(e);
            setErrors(f);
            if (!Object.keys(f).length) toast.error(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="grid gap-5 px-5 py-5 sm:px-6 xl:grid-cols-[200px_1fr_260px_auto] xl:items-start">
            <div>
                <div className="font-display font-semibold text-white">{TYPE_LABEL[rule.transaction_type] ?? rule.transaction_type}</div>
                <div className="font-mono text-[11px] text-ink-500">{rule.transaction_type}</div>
                <div className="mt-1 text-[11px] text-ink-400">Updated {formatDate(rule.updated_at)}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Input label="Flat" inputMode="decimal" leading={<span className="text-xs">€</span>} value={form.flat} onChange={(e) => setForm({ ...form, flat: e.target.value })} error={errors.flat_minor} />
                <Input label="Percentage" inputMode="decimal" trailing={<Percent className="size-3.5" />} value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} error={errors.percent_bp} hint="max 10 %" />
                <Input label="Minimum" inputMode="decimal" placeholder="none" leading={<span className="text-xs">€</span>} value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} error={errors.min_minor} />
                <Input label="Maximum" inputMode="decimal" placeholder="none" leading={<span className="text-xs">€</span>} value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} error={errors.max_minor} />
            </div>

            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-ink-400 uppercase">
                    <Calculator className="size-3.5" /> Customer pays
                </div>
                <dl className="space-y-1 text-xs">
                    {SAMPLES.map((amount) => (
                        <div key={amount} className="flex justify-between gap-3">
                            <dt className="text-ink-400">on {money(amount)}</dt>
                            <dd className="font-medium text-ink-100 tabular-nums">{preview ? money(feeFor(preview, amount)) : '—'}</dd>
                        </div>
                    ))}
                </dl>
            </div>

            <div className="flex gap-2 xl:pt-6">
                {dirty && (
                    <Button variant="ghost" size="sm" onClick={() => setForm(initial)} disabled={busy}>
                        Reset
                    </Button>
                )}
                <Button size="sm" icon={<Save className="size-4" />} onClick={save} loading={busy} disabled={!dirty || !valid}>
                    Save
                </Button>
            </div>
        </motion.div>
    );
}

const MONEY_SETTINGS: { key: Exclude<keyof BankSettings, 'payees_auto_approve'>; label: string; hint: string }[] = [
    { key: 'auto_approve_internal_max_minor', label: 'Auto-approve internal transfers up to', hint: 'Larger transfers between BankTech accounts wait in the review queue.' },
    { key: 'auto_approve_instant_max_minor', label: 'Auto-approve SEPA Instant up to', hint: 'Larger instant payments are held for a decision.' },
    { key: 'sepa_instant_max_minor', label: 'SEPA Instant maximum', hint: 'Scheme cap per payment (€1 – €100,000).' },
    { key: 'document_required_over_minor', label: 'Supporting document required above', hint: 'Customers must upload an invoice or contract for larger payments.' },
    { key: 'daily_outgoing_limit_minor', label: 'Daily outgoing limit per customer', hint: 'Sum of pending and completed payments out per calendar day.' },
    { key: 'max_card_daily_limit_minor', label: 'Highest card daily limit', hint: 'Customers can set their card limit up to this value.' },
];

function SettingsForm({ initial }: { initial: BankSettings }) {
    const refresh = useAdminRefresh();
    const start = useMemo(
        () => ({
            ...(Object.fromEntries(MONEY_SETTINGS.map((s) => [s.key, minorToInput(Number(initial[s.key]))])) as Record<(typeof MONEY_SETTINGS)[number]['key'], string>),
            payees_auto_approve: Boolean(initial.payees_auto_approve),
        }),
        [initial],
    );
    const [form, setForm] = useState(start);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);

    useEffect(() => setForm(start), [start]);

    const changed: Partial<BankSettings> = {};
    const invalid: string[] = [];
    for (const s of MONEY_SETTINGS) {
        if (form[s.key] === start[s.key]) continue;
        const minor = toMinor(form[s.key]);
        if (minor === null) invalid.push(s.key);
        else changed[s.key] = minor;
    }
    if (form.payees_auto_approve !== start.payees_auto_approve) changed.payees_auto_approve = form.payees_auto_approve;
    const dirty = Object.keys(changed).length > 0 || invalid.length > 0;

    const save = async () => {
        if (invalid.length) {
            setErrors(Object.fromEntries(invalid.map((k) => [k, 'Enter an amount such as 1000.00'])));
            return;
        }
        setBusy(true);
        setErrors({});
        try {
            await api.patch('/admin/settings', changed);
            toast.success('Settings saved', { description: `${Object.keys(changed).length} value${Object.keys(changed).length === 1 ? '' : 's'} changed` });
            await refresh();
        } catch (e) {
            const f = fieldErrors(e);
            setErrors(f);
            if (!Object.keys(f).length) toast.error(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card>
            <CardHeader
                title={
                    <span className="inline-flex items-center gap-2">
                        <SlidersHorizontal className="size-4 text-brand-200" /> Limits & automation
                    </span>
                }
                description="Read on every payment, cached as one entry and invalidated on save."
                actions={
                    <>
                        {dirty && (
                            <Button variant="ghost" size="sm" onClick={() => setForm(start)} disabled={busy}>
                                Discard
                            </Button>
                        )}
                        <Button size="sm" icon={<Save className="size-4" />} onClick={save} loading={busy} disabled={!dirty}>
                            Save changes
                        </Button>
                    </>
                }
            />
            <CardBody className="grid gap-x-6 gap-y-5 md:grid-cols-2">
                {MONEY_SETTINGS.map((s) => (
                    <Input
                        key={s.key}
                        label={s.label}
                        hint={s.hint}
                        inputMode="decimal"
                        leading={<span className="text-xs">€</span>}
                        value={form[s.key]}
                        onChange={(e) => setForm({ ...form, [s.key]: e.target.value })}
                        error={errors[s.key]}
                        className={cn(form[s.key] !== start[s.key] && 'border-brand-400/50')}
                    />
                ))}
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 md:col-span-2">
                    <Switch
                        checked={form.payees_auto_approve}
                        onChange={(v) => setForm({ ...form, payees_auto_approve: v })}
                        label={
                            <span className="text-left">
                                <span className="block font-medium text-white">Auto-approve new payees</span>
                                <span className="block text-xs text-ink-400">Off (recommended): an admin reviews every new beneficiary before money can be sent to it.</span>
                            </span>
                        }
                    />
                </div>
            </CardBody>
        </Card>
    );
}
