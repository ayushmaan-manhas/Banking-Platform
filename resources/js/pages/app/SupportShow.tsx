import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, Download, Lock, Paperclip, Send, X } from 'lucide-react';
import { api, downloadFile, errorMessage, fieldErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Ticket } from '@/lib/types';
import { cn, formatDate, initials, money, timeAgo } from '@/lib/utils';
import { Card, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { Logo } from '@/components/marketing/Logo';

const MAX_FILE = 5 * 1024 * 1024;

export default function SupportShow() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [reply, setReply] = useState('');
    const [attachment, setAttachment] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [confirmClose, setConfirmClose] = useState(false);
    const bottom = useRef<HTMLDivElement>(null);

    const ticket = useQuery({
        queryKey: ['tickets', 'show', id],
        queryFn: async () => (await api.get<{ data: Ticket }>(`/tickets/${id}`)).data.data,
        refetchInterval: 30_000, // staff replies appear without reloading
    });

    const messages = ticket.data?.messages ?? [];

    useEffect(() => {
        bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages.length]);

    const send = useMutation({
        mutationFn: async () => {
            const body = new FormData();
            body.append('message', reply.trim());
            if (attachment) body.append('attachment', attachment);
            return (await api.post<{ data: Ticket }>(`/tickets/${id}/messages`, body)).data.data;
        },
        onSuccess: (data) => {
            queryClient.setQueryData(['tickets', 'show', id], data);
            void queryClient.invalidateQueries({ queryKey: ['tickets'], exact: false });
            setReply('');
            setAttachment(null);
            setError(null);
        },
        onError: (e) => {
            const f = fieldErrors(e);
            setError(f.message ?? f.attachment ?? errorMessage(e));
        },
    });

    const close = useMutation({
        mutationFn: async () => (await api.post<{ data: Ticket }>(`/tickets/${id}/close`)).data.data,
        onSuccess: () => {
            toast.success('Ticket closed. Reply any time to reopen it.');
            void queryClient.invalidateQueries({ queryKey: ['tickets'] });
        },
    });

    if (ticket.isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-10 w-72" />
                <Skeleton className="h-96 rounded-2xl" />
            </div>
        );
    }

    if (!ticket.data) {
        return (
            <Card className="p-10 text-center text-sm text-ink-300">
                This ticket could not be found.{' '}
                <Link to="/app/support" className="text-brand-200 hover:text-white">
                    Back to support
                </Link>
            </Card>
        );
    }

    const t = ticket.data;
    const closed = t.status === 'closed';

    return (
        <div>
            <Link to="/app/support" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-white">
                <ArrowLeft className="size-4" /> All tickets
            </Link>
            <PageHeader
                eyebrow={<span className="font-mono normal-case">{t.reference}</span>}
                title={t.subject}
                description={`${t.category_label} · opened ${formatDate(t.created_at)}`}
                actions={
                    <>
                        <StatusBadge status={t.status} />
                        <Badge tone={t.priority === 'urgent' ? 'danger' : t.priority === 'high' ? 'warning' : 'neutral'}>{t.priority} priority</Badge>
                        {!closed && (
                            <Button size="sm" variant="outline" icon={<CheckCircle2 className="size-4" />} onClick={() => setConfirmClose(true)}>
                                Mark as solved
                            </Button>
                        )}
                    </>
                }
            />

            <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
                <Card className="flex min-h-[28rem] flex-col">
                    <div className="flex-1 space-y-5 p-4 sm:p-6">
                        <AnimatePresence initial={false}>
                            {messages.map((m) => {
                                const mine = !m.is_staff;
                                return (
                                    <motion.div
                                        key={m.id}
                                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        className={cn('flex gap-3', mine && 'flex-row-reverse')}
                                    >
                                        {mine ? (
                                            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-xs font-semibold text-white">{initials(user?.display_name)}</span>
                                        ) : (
                                            <Logo compact className="shrink-0" />
                                        )}
                                        <div className={cn('max-w-[85%] sm:max-w-[75%]', mine && 'text-right')}>
                                            <div className={cn('mb-1 text-xs text-ink-400', mine && 'text-right')}>
                                                <span className="font-medium text-ink-200">{mine ? 'You' : 'BankTech Support'}</span> · {timeAgo(m.created_at)}
                                            </div>
                                            <div
                                                className={cn(
                                                    'inline-block rounded-2xl px-4 py-3 text-left text-sm leading-relaxed whitespace-pre-wrap',
                                                    mine ? 'rounded-tr-md bg-brand-gradient text-white' : 'glass rounded-tl-md text-ink-100',
                                                )}
                                            >
                                                {m.body}
                                            </div>
                                            {m.attachment_name && (
                                                <button
                                                    onClick={() => downloadFile(`/tickets/${t.id}/messages/${m.id}/attachment`, m.attachment_name!).catch((e) => toast.error(errorMessage(e)))}
                                                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-xs text-ink-200 hover:bg-white/10 hover:text-white"
                                                >
                                                    <Paperclip className="size-3.5" /> {m.attachment_name}
                                                    <Download className="size-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                        {t.status === 'open' && t.last_reply_by === 'customer' && (
                            <p className="text-center text-xs text-ink-400">Our team has your message and will reply here. You will get a notification.</p>
                        )}
                        <div ref={bottom} />
                    </div>

                    <form
                        className="border-t border-white/5 p-4 sm:p-5"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (reply.trim().length >= 2) send.mutate();
                        }}
                    >
                        {closed && (
                            <p className="mb-3 flex items-center gap-2 text-xs text-ink-400">
                                <Lock className="size-3.5" /> This ticket is closed. Writing a reply reopens it.
                            </p>
                        )}
                        <Textarea
                            aria-label="Your reply"
                            placeholder="Write a reply…"
                            rows={3}
                            maxLength={5000}
                            value={reply}
                            onChange={(e) => setReply(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && reply.trim().length >= 2) send.mutate();
                            }}
                            className="min-h-20"
                        />
                        {error && <p className="mt-2 text-xs text-danger-400">{error}</p>}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            {attachment ? (
                                <span className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-ink-200">
                                    <Paperclip className="size-3.5" /> <span className="max-w-48 truncate">{attachment.name}</span>
                                    <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment" className="rounded p-0.5 hover:bg-white/10">
                                        <X className="size-3" />
                                    </button>
                                </span>
                            ) : (
                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-ink-300 transition hover:bg-white/5 hover:text-white">
                                    <Paperclip className="size-3.5" /> Attach file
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
                            <span className="flex items-center gap-3">
                                <span className="hidden text-[11px] text-ink-500 sm:inline">Ctrl + Enter to send</span>
                                <Button type="submit" size="sm" loading={send.isPending} disabled={reply.trim().length < 2} icon={<Send className="size-4" />}>
                                    {closed ? 'Reply & reopen' : 'Send'}
                                </Button>
                            </span>
                        </div>
                    </form>
                </Card>

                <aside className="space-y-4">
                    <Card className="p-5">
                        <p className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">Details</p>
                        <dl className="mt-3 space-y-2.5 text-sm">
                            <div className="flex justify-between gap-3">
                                <dt className="text-ink-400">Reference</dt>
                                <dd className="font-mono text-ink-100">{t.reference}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-ink-400">Category</dt>
                                <dd className="text-right text-ink-100">{t.category_label}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-ink-400">Last reply</dt>
                                <dd className="text-ink-100">{timeAgo(t.last_reply_at)}</dd>
                            </div>
                            {t.closed_at && (
                                <div className="flex justify-between gap-3">
                                    <dt className="text-ink-400">Closed</dt>
                                    <dd className="text-ink-100">{formatDate(t.closed_at, false)}</dd>
                                </div>
                            )}
                        </dl>
                    </Card>
                    {t.transaction && (
                        <Card className="p-5">
                            <p className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">Related payment</p>
                            <p className="mt-3 font-mono text-sm text-white">{t.transaction.reference}</p>
                            <div className="mt-1 flex items-center justify-between">
                                <span className="text-sm text-ink-200 tabular-nums">{money(t.transaction.amount_minor)}</span>
                                <StatusBadge status={t.transaction.status} />
                            </div>
                            <Link to={`/app/transactions?q=${t.transaction.reference}`} className="mt-3 inline-block text-xs text-brand-200 hover:text-white">
                                View in transactions
                            </Link>
                        </Card>
                    )}
                    <Card className="p-5 text-xs leading-relaxed text-ink-400">
                        BankTech staff will never ask for your PIN, password or full card number in a ticket.
                    </Card>
                </aside>
            </div>

            <ConfirmDialog
                open={confirmClose}
                title="Mark this ticket as solved?"
                description="It will be closed. If anything else comes up, just reply and it reopens."
                confirmLabel="Close ticket"
                tone="success"
                onClose={() => setConfirmClose(false)}
                onConfirm={() => close.mutateAsync()}
            />
        </div>
    );
}
