import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowRight, CreditCard, HelpCircle, Inbox, LifeBuoy, MessageSquare, Paperclip, Receipt, Send, ShieldAlert, UserCog, X } from 'lucide-react';
import { api, errorMessage, fieldErrors, type Paginated } from '@/lib/api';
import { useAppConfig } from '@/lib/queries';
import type { Ticket } from '@/lib/types';
import { cn, timeAgo } from '@/lib/utils';
import { Card, CardHeader, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';

const CATEGORY_ICON: Record<string, typeof LifeBuoy> = {
    account: UserCog,
    payment: Send,
    card: CreditCard,
    security: ShieldAlert,
    fees: Receipt,
    other: HelpCircle,
};

const PRIORITIES = [
    { value: 'low', label: 'Low', hint: 'A question, no rush' },
    { value: 'normal', label: 'Normal', hint: 'Within a working day' },
    { value: 'high', label: 'High', hint: 'Blocks something I need' },
    { value: 'urgent', label: 'Urgent', hint: 'Fraud, lost card, money missing' },
] as const;

const PRIORITY_TONE ={ low: 'neutral', normal: 'info', high: 'warning', urgent: 'danger' } as const;

const MAX_FILE = 5 * 1024 * 1024;

/** "Raise a ticket": customers describe any issue or question; the bank's team answers in a thread. */
export default function Support() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const config = useAppConfig();
    const [status, setStatus] = useState<'all' | 'open' | 'answered' | 'closed'>('all');
    const [page, setPage] = useState(1);

    const initialCategory = params.get('category') ?? (params.get('tx') ? 'payment' : '');
    const [form, setForm] = useState({
        category: initialCategory,
        subject: '',
        message: '',
        priority: initialCategory === 'card' ? 'high' : 'normal',
        transaction_reference: params.get('tx') ?? '',
    });
    const [attachment, setAttachment] = useState<File | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const tickets = useQuery({
        queryKey: ['tickets', status, page],
        queryFn: async () => (await api.get<Paginated<Ticket>>('/tickets', { params: { status: status === 'all' ? undefined : status, page } })).data,
        placeholderData: keepPreviousData,
    });

    const create = useMutation({
        mutationFn: async () => {
            const body = new FormData();
            body.append('category', form.category);
            body.append('subject', form.subject.trim());
            body.append('message', form.message.trim());
            body.append('priority', form.priority);
            if (form.transaction_reference.trim()) body.append('transaction_reference', form.transaction_reference.trim().toUpperCase());
            if (attachment) body.append('attachment', attachment);
            return (await api.post<{ data: Ticket }>('/tickets', body)).data.data;
        },
        onSuccess: (ticket) => {
            toast.success(`Ticket ${ticket.reference} created. We will reply here and by email.`);
            void queryClient.invalidateQueries({ queryKey: ['tickets'] });
            void queryClient.invalidateQueries({ queryKey: ['overview'] });
            navigate(`/app/support/${ticket.id}`);
        },
        onError: (e) => {
            const fields = fieldErrors(e);
            setErrors(fields);
            if (!Object.keys(fields).length) toast.error(errorMessage(e));
        },
    });

    const set = (k: keyof typeof form) => (e: { target: { value: string } }) => {
        setForm((f) => ({ ...f, [k]: e.target.value }));
        setErrors((er) => ({ ...er, [k]: '' }));
    };

    const valid = form.category && form.subject.trim().length >= 4 && form.message.trim().length >= 10;
    const categories = config.data?.ticket_categories ?? [];

    return (
        <div>
            <PageHeader eyebrow="Support" title="How can we help?" description="Raise a ticket for any issue or question. Our team replies in the thread, and you get a notification and an email when they do." />

            <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
                <Card className="relative overflow-hidden">
                    <div aria-hidden className="pointer-events-none absolute -top-24 -left-20 size-72 rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.2),transparent_65%)]" />
                    <CardHeader title="Raise a ticket" description="The more detail, the faster we can solve it." />
                    <form
                        className="relative space-y-6 p-5 sm:p-6"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (valid) create.mutate();
                        }}
                    >
                        <fieldset>
                            <legend className="mb-2 text-[13px] font-medium text-ink-200">
                                What is it about?<span className="ml-0.5 text-danger-400">*</span>
                            </legend>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {categories.map((c, i) => {
                                    const Icon = CATEGORY_ICON[c.value] ?? HelpCircle;
                                    const active = form.category === c.value;
                                    return (
                                        <motion.button
                                            key={c.value}
                                            type="button"
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.04 }}
                                            whileTap={{ scale: 0.97 }}
                                            onClick={() => setForm((f) => ({ ...f, category: c.value }))}
                                            aria-pressed={active}
                                            className={cn(
                                                'flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-sm transition',
                                                active ? 'border-brand-400/60 bg-brand-500/10 text-white ring-4 ring-brand-500/10' : 'border-white/10 text-ink-200 hover:border-white/25 hover:bg-white/[0.03]',
                                            )}
                                        >
                                            <span className={cn('grid size-8 place-items-center rounded-lg', active ? 'bg-brand-gradient text-white' : 'bg-white/5 text-ink-300')}>
                                                <Icon className="size-4" />
                                            </span>
                                            {c.label}
                                        </motion.button>
                                    );
                                })}
                            </div>
                            {errors.category && <p className="mt-1.5 text-xs text-danger-400">{errors.category}</p>}
                        </fieldset>

                        <Input label="Subject" required maxLength={160} placeholder="e.g. Payment to Anna not arrived" value={form.subject} onChange={set('subject')} error={errors.subject} />

                        <Textarea
                            label="Describe the issue"
                            required
                            rows={6}
                            maxLength={5000}
                            placeholder="What happened, when, and what you expected. Never include your PIN or password."
                            value={form.message}
                            onChange={set('message')}
                            error={errors.message}
                            hint={`${form.message.trim().length}/5000 · at least 10 characters`}
                        />

                        <div>
                            <p className="mb-2 text-[13px] font-medium text-ink-200">Priority</p>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {PRIORITIES.map((p) => (
                                    <button
                                        key={p.value}
                                        type="button"
                                        onClick={() => setForm((f) => ({ ...f, priority: p.value }))}
                                        aria-pressed={form.priority === p.value}
                                        className={cn(
                                            'rounded-xl border px-3 py-2 text-left transition',
                                            form.priority === p.value ? 'border-brand-400/60 bg-brand-500/10' : 'border-white/10 hover:border-white/25',
                                        )}
                                    >
                                        <span className="block text-sm font-medium text-white">{p.label}</span>
                                        <span className="block text-[11px] leading-tight text-ink-400">{p.hint}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Related payment reference"
                                placeholder="e.g. TX7K2M9QPA"
                                value={form.transaction_reference}
                                onChange={set('transaction_reference')}
                                error={errors.transaction_reference}
                                className="font-mono uppercase"
                                hint="Optional. Find it in the payment's details."
                            />
                            <div className="space-y-1.5">
                                <p className="text-[13px] font-medium text-ink-200">Attachment</p>
                                {attachment ? (
                                    <div className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-ink-100">
                                        <Paperclip className="size-4 shrink-0 text-ink-400" />
                                        <span className="truncate">{attachment.name}</span>
                                        <button type="button" onClick={() => setAttachment(null)} className="ml-auto rounded p-1 text-ink-400 hover:bg-white/10 hover:text-white" aria-label="Remove attachment">
                                            <X className="size-3.5" />
                                        </button>
                                    </div>
                                ) : (
                                    <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 px-3 text-sm text-ink-300 transition hover:border-brand-400/50 hover:text-white">
                                        <Paperclip className="size-4" /> Add screenshot or PDF
                                        <input
                                            type="file"
                                            accept=".jpg,.jpeg,.png,.pdf"
                                            className="sr-only"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0] ?? null;
                                                if (f && f.size > MAX_FILE) return toast.error('The file is larger than 5 MB.');
                                                setAttachment(f);
                                            }}
                                        />
                                    </label>
                                )}
                                <p className="text-xs text-ink-400">{errors.attachment ?? 'JPG, PNG or PDF, up to 5 MB.'}</p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-5">
                            <p className="flex items-center gap-2 text-xs text-ink-400">
                                <ShieldAlert className="size-3.5 text-warning-400" /> Card lost or stolen? Freeze it first in Cards.
                            </p>
                            <Button type="submit" loading={create.isPending} disabled={!valid} icon={<Send className="size-4" />}>
                                Submit ticket
                            </Button>
                        </div>
                    </form>
                </Card>

                <Card className="h-fit">
                    <CardHeader title="My tickets" description="Newest activity first" />
                    <div className="border-b border-white/5 px-4 py-3">
                        <Tabs
                            value={status}
                            onChange={(v) => {
                                setStatus(v);
                                setPage(1);
                            }}
                            items={[
                                { value: 'all', label: 'All' },
                                { value: 'open', label: 'Open' },
                                { value: 'answered', label: 'Answered' },
                                { value: 'closed', label: 'Closed' },
                            ]}
                        />
                    </div>
                    {tickets.isLoading ? (
                        <div className="space-y-2 p-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-16" />
                            ))}
                        </div>
                    ) : tickets.data?.data.length === 0 ? (
                        <EmptyState icon={<Inbox className="size-6" />} title="No tickets here" description="Tickets you raise appear here with every reply." />
                    ) : (
                        <ul className="divide-y divide-white/5">
                            {tickets.data?.data.map((t) => (
                                <li key={t.id}>
                                    <Link to={`/app/support/${t.id}`} className="group flex items-start gap-3 px-5 py-4 transition hover:bg-white/[0.03]">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/5 text-ink-300">
                                            {(() => {
                                                const Icon = CATEGORY_ICON[t.category] ?? MessageSquare;
                                                return <Icon className="size-4" />;
                                            })()}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-2">
                                                <span className="truncate text-sm font-medium text-white">{t.subject}</span>
                                                {t.last_reply_by === 'staff' && t.status === 'answered' && <span className="size-2 shrink-0 rounded-full bg-aqua-400" title="New reply" />}
                                            </span>
                                            <span className="mt-0.5 block text-xs text-ink-400">
                                                <span className="font-mono">{t.reference}</span> · {t.category_label} · {timeAgo(t.last_reply_at ?? t.created_at)}
                                                {t.messages_count ? ` · ${t.messages_count} message${t.messages_count === 1 ? '' : 's'}` : ''}
                                            </span>
                                            <span className="mt-2 flex gap-1.5">
                                                <StatusBadge status={t.status} />
                                                {t.priority !== 'normal' && <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>}
                                            </span>
                                        </span>
                                        <ArrowRight className="mt-2 size-4 shrink-0 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <Pagination meta={tickets.data?.meta} onPage={setPage} />
                </Card>
            </div>
        </div>
    );
}
