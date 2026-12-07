import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Headset, LifeBuoy, Paperclip, Receipt, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, downloadFile, errorMessage, fieldErrors } from '@/lib/api';
import { useAppConfig } from '@/lib/queries';
import type { Ticket } from '@/lib/types';
import { cn, formatDate, money, timeAgo } from '@/lib/utils';
import { Card, CardBody, CardHeader, EmptyState, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Field';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { Avatar, DetailList, useAdminRefresh } from '@/components/admin/common';
import { PriorityBadge } from '@/components/admin/PriorityBadge';
import { TransactionDrawer } from '@/components/admin/TransactionDrawer';

const MAX_BYTES = 5 * 1024 * 1024;

export default function TicketShow() {
    const { id = '' } = useParams();
    const refresh = useAdminRefresh();
    const config = useAppConfig();
    const [closing, setClosing] = useState(false);
    const [openTx, setOpenTx] = useState<string | null>(null);

    const query = useQuery({
        queryKey: ['admin', 'ticket', id],
        queryFn: async () => (await api.get<{ data: Ticket }>(`/admin/tickets/${id}`)).data.data,
        refetchInterval: 30_000, // pick up customer replies while the thread is open
    });

    const update = async (patch: { priority?: string; category?: string }) => {
        try {
            await api.patch(`/admin/tickets/${id}`, patch);
            toast.success('Ticket updated');
            await refresh();
        } catch (e) {
            toast.error(errorMessage(e));
        }
    };

    if (query.isError) {
        return (
            <Card>
                <EmptyState icon={<LifeBuoy className="size-6" />} title="Ticket not found" description={errorMessage(query.error)} action={<Link to="/admin/tickets" className="text-sm text-brand-200 hover:underline">Back to tickets</Link>} />
            </Card>
        );
    }

    const ticket = query.data;

    return (
        <div className="space-y-6">
            <Link to="/admin/tickets" className="inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-white">
                <ArrowLeft className="size-4" /> Support tickets
            </Link>

            {!ticket ? (
                <div className="grid gap-6 lg:grid-cols-3">
                    <Skeleton className="h-[60vh] rounded-2xl lg:col-span-2" />
                    <Skeleton className="h-80 rounded-2xl" />
                </div>
            ) : (
                <>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono text-aqua-300">{ticket.reference}</span>
                                <StatusBadge status={ticket.status} />
                                <PriorityBadge priority={ticket.priority} />
                            </div>
                            <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{ticket.subject}</h1>
                            <p className="mt-1 text-sm text-ink-300">
                                {ticket.category_label} · opened {formatDate(ticket.created_at)}
                            </p>
                        </div>
                        {ticket.status !== 'closed' && (
                            <Button variant="outline" icon={<CheckCircle2 className="size-4" />} onClick={() => setClosing(true)}>
                                Close ticket
                            </Button>
                        )}
                    </div>

                    <div className="grid gap-6 lg:grid-cols-3">
                        <Card className="flex flex-col lg:col-span-2">
                            <Thread ticket={ticket} />
                            <Composer ticketId={ticket.id} closed={ticket.status === 'closed'} />
                        </Card>

                        <div className="space-y-6">
                            <Card>
                                <CardHeader title="Customer" />
                                <CardBody>
                                    {ticket.user ? (
                                        <Link to={`/admin/customers/${ticket.user.id}`} className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-white/[0.03]">
                                            <Avatar name={ticket.user.name} />
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium text-white">{ticket.user.name}</span>
                                                <span className="block truncate text-xs text-ink-400">{ticket.user.email}</span>
                                            </span>
                                        </Link>
                                    ) : (
                                        '—'
                                    )}
                                </CardBody>
                            </Card>

                            <Card>
                                <CardHeader title="Triage" description="Priority orders the queue." />
                                <CardBody className="space-y-4">
                                    <Select
                                        label="Priority"
                                        value={ticket.priority}
                                        onChange={(e) => void update({ priority: e.target.value })}
                                        options={[
                                            { value: 'urgent', label: 'Urgent' },
                                            { value: 'high', label: 'High' },
                                            { value: 'normal', label: 'Normal' },
                                            { value: 'low', label: 'Low' },
                                        ]}
                                    />
                                    <Select
                                        label="Category"
                                        value={ticket.category}
                                        onChange={(e) => void update({ category: e.target.value })}
                                        options={config.data?.ticket_categories ?? [{ value: ticket.category, label: ticket.category_label }]}
                                    />
                                    <DetailList
                                        className="sm:grid-cols-2"
                                        items={[
                                            ['Last reply', timeAgo(ticket.last_reply_at)],
                                            ['Waiting on', ticket.status === 'closed' ? 'Nobody' : ticket.last_reply_by === 'staff' ? 'Customer' : 'BankTech'],
                                            ['Closed', formatDate(ticket.closed_at)],
                                            ['Messages', ticket.messages?.length ?? 0],
                                        ]}
                                    />
                                </CardBody>
                            </Card>

                            {ticket.transaction && (
                                <Card>
                                    <CardHeader title="Linked transaction" />
                                    <button onClick={() => setOpenTx(ticket.transaction!.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/[0.03] sm:px-6">
                                        <span className="grid size-9 place-items-center rounded-xl bg-white/[0.05] text-ink-200">
                                            <Receipt className="size-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-mono text-xs text-white">{ticket.transaction.reference}</span>
                                            <span className="block text-xs text-ink-400">{money(ticket.transaction.amount_minor)}</span>
                                        </span>
                                        <StatusBadge status={ticket.transaction.status} />
                                    </button>
                                </Card>
                            )}
                        </div>
                    </div>

                    <ConfirmDialog
                        open={closing}
                        title="Close this ticket?"
                        description="The customer is notified. If they reply later, the ticket reopens automatically."
                        confirmLabel="Close ticket"
                        onConfirm={async () => {
                            await api.post(`/admin/tickets/${ticket.id}/close`);
                            toast.success('Ticket closed');
                            await refresh();
                        }}
                        onClose={() => setClosing(false)}
                    />
                    <TransactionDrawer id={openTx} onClose={() => setOpenTx(null)} />
                </>
            )}
        </div>
    );
}

function Thread({ ticket }: { ticket: Ticket }) {
    const end = useRef<HTMLDivElement>(null);
    const count = ticket.messages?.length ?? 0;

    useEffect(() => {
        end.current?.scrollIntoView({ block: 'nearest' });
    }, [count]);

    return (
        <div className="max-h-[62vh] min-h-72 flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-6">
            <AnimatePresence initial={false}>
                {ticket.messages?.map((m) => (
                    <motion.div
                        key={m.id}
                        layout
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className={cn('flex gap-3', m.is_staff && 'flex-row-reverse')}
                    >
                        {m.is_staff ? (
                            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white">
                                <Headset className="size-4" />
                            </span>
                        ) : (
                            <Avatar name={ticket.user?.name ?? m.author} />
                        )}
                        <div className={cn('max-w-[85%] min-w-0', m.is_staff && 'text-right')}>
                            <div className="mb-1 text-xs text-ink-400">
                                <span className="font-medium text-ink-200">{m.is_staff ? 'BankTech Support' : ticket.user?.name ?? m.author}</span> · <span title={formatDate(m.created_at)}>{timeAgo(m.created_at)}</span>
                            </div>
                            <div
                                className={cn(
                                    'inline-block rounded-2xl px-4 py-3 text-left text-sm leading-relaxed whitespace-pre-wrap',
                                    m.is_staff ? 'rounded-tr-md bg-brand-500/15 text-ink-100 ring-1 ring-brand-400/25' : 'rounded-tl-md bg-white/[0.05] text-ink-100 ring-1 ring-white/10',
                                )}
                            >
                                {m.body}
                            </div>
                            {m.attachment_name && (
                                <div>
                                    <button
                                        onClick={() => downloadFile(`/admin/tickets/${ticket.id}/messages/${m.id}/attachment`, m.attachment_name ?? 'attachment').catch((e) => toast.error(errorMessage(e)))}
                                        className="mt-2 inline-flex max-w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-ink-200 transition hover:border-white/20 hover:text-white"
                                    >
                                        <Paperclip className="size-3.5 shrink-0" />
                                        <span className="truncate">{m.attachment_name}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
            <div ref={end} />
        </div>
    );
}

function Composer({ ticketId, closed }: { ticketId: string; closed: boolean }) {
    const refresh = useAdminRefresh();
    const [message, setMessage] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);
    const input = useRef<HTMLInputElement>(null);

    const pick = (f: File | undefined) => {
        if (!f) return;
        if (f.size > MAX_BYTES) {
            toast.error('Attachments can be at most 5 MB');
            return;
        }
        setFile(f);
    };

    const send = async () => {
        if (message.trim().length < 2) {
            setError('Write a reply first.');
            return;
        }
        setBusy(true);
        setError(undefined);
        try {
            const body = new FormData();
            body.append('message', message.trim());
            if (file) body.append('attachment', file);
            await api.post(`/admin/tickets/${ticketId}/messages`, body);
            setMessage('');
            setFile(null);
            toast.success('Reply sent', { description: 'The customer gets an email and a notification.' });
            await refresh();
        } catch (e) {
            const f = fieldErrors(e);
            setError(f.message ?? f.attachment ?? errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="border-t border-white/5 bg-white/[0.015] p-4 sm:p-5">
            {closed && <p className="mb-3 text-xs text-ink-400">This ticket is closed. Replying reopens the conversation for the customer.</p>}
            <Textarea
                aria-label="Reply"
                placeholder="Write a reply to the customer…"
                rows={4}
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send();
                }}
                error={error}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <input ref={input} type="file" accept=".jpg,.jpeg,.png,.pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                    <Button variant="ghost" size="sm" icon={<Paperclip className="size-4" />} onClick={() => input.current?.click()}>
                        Attach
                    </Button>
                    {file && (
                        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs text-ink-200">
                            <span className="truncate">{file.name}</span>
                            <button
                                onClick={() => {
                                    setFile(null);
                                    if (input.current) input.current.value = '';
                                }}
                                aria-label="Remove attachment"
                                className="text-ink-400 hover:text-white"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-3">
                    <span className="hidden text-[11px] text-ink-500 sm:inline">Ctrl + Enter to send</span>
                    <Button icon={<Send className="size-4" />} onClick={send} loading={busy}>
                        Send reply
                    </Button>
                </div>
            </div>
        </div>
    );
}
