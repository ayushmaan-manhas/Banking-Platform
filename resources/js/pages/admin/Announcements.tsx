import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Bell, CheckCircle2, Info, Loader2, Megaphone, Send, ShieldAlert, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api, fieldErrors, type Paginated } from '@/lib/api';
import { cn, formatDate, timeAgo } from '@/lib/utils';
import { Card, CardBody, CardHeader, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Table';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { NotificationIcon } from '@/components/app/NotificationBell';
import { useAdminRefresh } from '@/components/admin/common';
import type { AdminCustomer, Announcement } from '@/components/admin/types';

type Level = Announcement['level'];

const LEVELS: { value: Level; label: string; icon: typeof Info; hint: string; ring: string }[] = [
    { value: 'info', label: 'Info', icon: Info, hint: 'News, features, tips', ring: 'ring-aqua-400/50 bg-aqua-400/10 text-aqua-300' },
    { value: 'success', label: 'Good news', icon: CheckCircle2, hint: 'Launches, resolved issues', ring: 'ring-success-400/50 bg-success-500/10 text-success-400' },
    { value: 'warning', label: 'Heads-up', icon: AlertTriangle, hint: 'Maintenance, changes', ring: 'ring-warning-400/50 bg-warning-400/10 text-warning-400' },
    { value: 'danger', label: 'Critical', icon: ShieldAlert, hint: 'Security, outages', ring: 'ring-danger-400/50 bg-danger-500/10 text-danger-400' },
];

const LEVEL_TONE = { info: 'info', success: 'success', warning: 'warning', danger: 'danger' } as const;

export default function Announcements() {
    const refresh = useAdminRefresh();
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [level, setLevel] = useState<Level>('info');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [confirmSend, setConfirmSend] = useState(false);
    const [toDelete, setToDelete] = useState<Announcement | null>(null);
    const [page, setPage] = useState(1);

    // Recipients = every active customer (the delivery job fans out to exactly that set).
    const audience = useQuery({
        queryKey: ['admin', 'customers', 'active-count'],
        queryFn: async () => (await api.get<Paginated<AdminCustomer>>('/admin/customers', { params: { status: 'active', per_page: 1 } })).data.meta.total,
        staleTime: 60_000,
    });

    const history = useQuery({
        queryKey: ['admin', 'announcements', page],
        queryFn: async () => (await api.get<Paginated<Announcement>>('/admin/announcements', { params: { page } })).data,
        placeholderData: keepPreviousData,
        // Delivery is a queued job: poll briefly until every announcement has been delivered.
        refetchInterval: (query) => (query.state.data?.data.some((a) => !a.delivered_at) ? 3000 : false),
    });

    const valid = title.trim().length >= 3 && body.trim().length >= 3;

    const send = async () => {
        setErrors({});
        try {
            await api.post('/admin/announcements', { title: title.trim(), body: body.trim(), level });
            toast.success('Announcement on its way', { description: `Delivering to ${audience.data ?? 'all'} active customers.` });
            setTitle('');
            setBody('');
            setLevel('info');
            setPage(1);
            await refresh();
        } catch (e) {
            const f = fieldErrors(e);
            setErrors(f);
            throw e; // keeps the confirm dialog open with the message
        }
    };

    const remove = async () => {
        if (!toDelete) return;
        const res = await api.delete<{ message: string }>(`/admin/announcements/${toDelete.id}`);
        toast.success(res.data.message);
        await refresh();
    };

    const previewTitle = title.trim() || 'Your headline appears here';
    const previewBody = body.trim() || 'Write a short message. Customers see it in the notification bell, as a toast if they are online, and on their Notifications page.';

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Engagement"
                title="Announcements"
                description="Broadcast a message to every active customer. It lands in their notification bell instantly, delivered by a queued fan-out job (idempotent, chunked inserts)."
            />

            <div className="grid gap-6 xl:grid-cols-5">
                {/* Composer */}
                <Card className="xl:col-span-3">
                    <CardHeader
                        title={
                            <span className="inline-flex items-center gap-2">
                                <Megaphone className="size-4 text-brand-200" /> New announcement
                            </span>
                        }
                        actions={
                            <Badge tone="brand">
                                <Users className="size-3" /> {audience.data ?? '…'} recipients
                            </Badge>
                        }
                    />
                    <CardBody className="space-y-5">
                        <div>
                            <div className="mb-2 text-[13px] font-medium text-ink-200">Tone</div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Announcement level">
                                {LEVELS.map((l) => (
                                    <button
                                        key={l.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={level === l.value}
                                        onClick={() => setLevel(l.value)}
                                        className={cn(
                                            'relative rounded-xl border border-white/10 px-3 py-2.5 text-left transition',
                                            level === l.value ? cn('ring-2', l.ring) : 'text-ink-300 hover:border-white/20 hover:text-white',
                                        )}
                                    >
                                        <l.icon className="size-4" />
                                        <span className="mt-1.5 block text-sm font-medium">{l.label}</span>
                                        <span className="block text-[11px] text-ink-400">{l.hint}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <Input
                            label="Title"
                            required
                            maxLength={120}
                            placeholder="e.g. SEPA Instant is live for every account"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            error={errors.title}
                            hint={`${title.length}/120`}
                        />
                        <Textarea
                            label="Message"
                            required
                            maxLength={2000}
                            rows={5}
                            placeholder="What changed, what customers need to do (if anything), and when."
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            error={errors.body}
                            hint={`${body.length}/2000`}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-5">
                            <p className="text-xs text-ink-400">Sent announcements can be deleted later; that also removes them from every inbox.</p>
                            <Button icon={<Send className="size-4" />} disabled={!valid} onClick={() => setConfirmSend(true)}>
                                Send to all customers
                            </Button>
                        </div>
                    </CardBody>
                </Card>

                {/* Live preview */}
                <div className="space-y-4 xl:col-span-2">
                    <div className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">Live preview · customer's bell</div>
                    <div className="relative">
                        <div aria-hidden className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-brand-500/10 blur-3xl" />
                        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 shadow-2xl">
                            <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
                                <div>
                                    <p className="font-display text-sm font-semibold text-white">Notifications</p>
                                    <p className="text-xs text-ink-400">1 unread</p>
                                </div>
                                <span className="relative grid size-9 place-items-center rounded-xl bg-white/5 text-ink-200">
                                    <motion.span key={title + level} animate={{ rotate: [0, -14, 12, -8, 6, 0] }} transition={{ duration: 0.6 }}>
                                        <Bell className="size-4.5" />
                                    </motion.span>
                                    <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-brand-gradient text-[9px] font-bold text-white ring-2 ring-ink-900">1</span>
                                </span>
                            </div>
                            <AnimatePresence mode="popLayout">
                                <motion.div
                                    key={level}
                                    initial={{ opacity: 0, x: 16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -16 }}
                                    transition={{ duration: 0.2 }}
                                    className="flex gap-3 bg-brand-500/[0.06] px-4 py-3"
                                >
                                    <NotificationIcon n={{ kind: 'announcement', level }} />
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-2">
                                            <span className={cn('truncate text-sm font-medium', title.trim() ? 'text-white' : 'text-ink-400')}>{previewTitle}</span>
                                            <span className="size-1.5 shrink-0 rounded-full bg-brand-400" />
                                        </span>
                                        <span className={cn('mt-0.5 line-clamp-2 block text-xs', body.trim() ? 'text-ink-300' : 'text-ink-500')}>{previewBody}</span>
                                        <span className="mt-1 block text-[11px] text-ink-500">Announcement · just now</span>
                                    </span>
                                </motion.div>
                            </AnimatePresence>
                            <div className="flex gap-3 border-t border-white/5 px-4 py-3 opacity-40">
                                <NotificationIcon n={{ kind: 'transaction', level: 'success' }} />
                                <span className="min-w-0 flex-1 space-y-1.5 pt-1">
                                    <span className="block h-2.5 w-2/3 rounded bg-white/10" />
                                    <span className="block h-2 w-full rounded bg-white/5" />
                                </span>
                            </div>
                        </div>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-400">
                        Online customers also get a toast within 30 seconds (the bell polls the unread count). The full text is on their Notifications page.
                    </p>
                </div>
            </div>

            {/* History */}
            <Card>
                <CardHeader title="Sent announcements" description={history.data ? `${history.data.meta.total} in total` : undefined} />
                {history.isLoading ? (
                    <div className="space-y-3 p-6">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-20 w-full" />
                        ))}
                    </div>
                ) : !history.data?.data.length ? (
                    <EmptyState icon={<Megaphone className="size-6" />} title="Nothing sent yet" description="Your first announcement will show up here with its delivery status." />
                ) : (
                    <ul className="divide-y divide-white/5">
                        <AnimatePresence initial={false}>
                            {history.data.data.map((a) => (
                                <motion.li key={a.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex gap-4 px-5 py-4 sm:px-6">
                                    <NotificationIcon n={{ kind: 'announcement', level: a.level }} />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-medium text-white">{a.title}</span>
                                            <Badge tone={LEVEL_TONE[a.level]}>{LEVELS.find((l) => l.value === a.level)?.label ?? a.level}</Badge>
                                        </div>
                                        <p className="mt-1 text-sm whitespace-pre-line text-ink-300">{a.body}</p>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
                                            <span title={formatDate(a.created_at)}>
                                                {a.author ?? 'Admin'} · {timeAgo(a.created_at)}
                                            </span>
                                            {a.delivered_at ? (
                                                <span className="inline-flex items-center gap-1 text-success-400">
                                                    <CheckCircle2 className="size-3.5" /> Delivered to {a.recipients_count ?? 0} customer{a.recipients_count === 1 ? '' : 's'}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-warning-400">
                                                    <Loader2 className="size-3.5 animate-spin" /> Delivering… (needs the queue worker)
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="sm" className="self-start text-ink-400 hover:text-danger-400" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(a)} aria-label={`Delete ${a.title}`} />
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                )}
                <Pagination meta={history.data?.meta} onPage={setPage} />
            </Card>

            <ConfirmDialog
                open={confirmSend}
                title="Send announcement?"
                description={`It goes to ${audience.data ?? 'all'} active customers right away and cannot be edited, only deleted.`}
                confirmLabel="Send now"
                onConfirm={send}
                onClose={() => setConfirmSend(false)}
            >
                <div className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <NotificationIcon n={{ kind: 'announcement', level }} />
                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">{title.trim()}</div>
                        <div className="line-clamp-2 text-xs text-ink-300">{body.trim()}</div>
                    </div>
                </div>
                {Object.keys(errors).length > 0 && <p className="text-xs text-danger-400">{Object.values(errors)[0]}</p>}
            </ConfirmDialog>

            <ConfirmDialog
                open={!!toDelete}
                title="Delete announcement?"
                description="It is removed from every customer's notifications as well. This cannot be undone."
                confirmLabel="Delete"
                tone="danger"
                onConfirm={remove}
                onClose={() => setToDelete(null)}
            >
                {toDelete && <p className="rounded-xl bg-white/[0.03] px-3 py-2 text-sm text-white">{toDelete.title}</p>}
            </ConfirmDialog>
        </div>
    );
}
