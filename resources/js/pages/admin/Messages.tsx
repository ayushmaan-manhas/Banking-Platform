import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Inbox, Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, type PageMeta } from '@/lib/api';
import { cn, formatDate, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';
import { Avatar, DetailList, Toolbar, useAdminRefresh } from '@/components/admin/common';
import type { ContactMessage } from '@/components/admin/types';

type Filter = 'all' | 'unread';
type InboxPage = { data: ContactMessage[]; meta: PageMeta & { unread: number } };

export default function Messages() {
    const refresh = useAdminRefresh();
    const [filter, setFilter] = useState<Filter>('all');
    const [page, setPage] = useState(1);
    const [open, setOpen] = useState<ContactMessage | null>(null);
    const [toDelete, setToDelete] = useState<ContactMessage | null>(null);

    const inbox = useQuery({
        queryKey: ['admin', 'messages', filter, page],
        queryFn: async () => (await api.get<InboxPage>('/admin/messages', { params: { filter: filter === 'unread' ? 'unread' : undefined, page } })).data,
        placeholderData: keepPreviousData,
    });

    const view = (m: ContactMessage) => {
        setOpen(m);
        if (!m.read_at) {
            void api.post<{ data: ContactMessage }>(`/admin/messages/${m.id}/read`).then((res) => {
                setOpen((current) => (current?.id === m.id ? res.data.data : current));
                void refresh();
            });
        }
    };

    const remove = async () => {
        if (!toDelete) return;
        await api.delete(`/admin/messages/${toDelete.id}`);
        toast.success('Message deleted');
        if (open?.id === toDelete.id) setOpen(null);
        await refresh();
    };

    return (
        <div className="space-y-6">
            <PageHeader eyebrow="Engagement" title="Contact inbox" description="Messages sent through the public contact form by visitors (not customers: they use support tickets)." />

            <Card>
                <Toolbar>
                    <Tabs
                        value={filter}
                        onChange={(v) => {
                            setFilter(v);
                            setPage(1);
                        }}
                        items={[
                            { value: 'all', label: 'All' },
                            { value: 'unread', label: 'Unread', count: inbox.data?.meta.unread },
                        ]}
                    />
                </Toolbar>

                {inbox.isLoading ? (
                    <div className="space-y-3 p-6">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full" />
                        ))}
                    </div>
                ) : !inbox.data?.data.length ? (
                    <EmptyState icon={<Inbox className="size-6" />} title={filter === 'unread' ? 'Inbox zero' : 'No messages yet'} description="Contact-form messages from the public site appear here." />
                ) : (
                    <ul className="divide-y divide-white/5">
                        {inbox.data.data.map((m, i) => (
                            <motion.li key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}>
                                <button onClick={() => view(m)} className={cn('flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-white/[0.03] sm:px-6', !m.read_at && 'bg-brand-500/[0.05]')}>
                                    <Avatar name={m.name} />
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-2">
                                            <span className={cn('truncate text-sm', m.read_at ? 'text-ink-200' : 'font-semibold text-white')}>{m.name}</span>
                                            {!m.read_at && <span className="size-1.5 shrink-0 rounded-full bg-brand-400" aria-label="Unread" />}
                                            <span className="ml-auto shrink-0 text-xs text-ink-400" title={formatDate(m.created_at)}>
                                                {timeAgo(m.created_at)}
                                            </span>
                                        </span>
                                        <span className={cn('block truncate text-sm', m.read_at ? 'text-ink-300' : 'text-ink-100')}>{m.subject}</span>
                                        <span className="block truncate text-xs text-ink-500">{m.message}</span>
                                    </span>
                                </button>
                            </motion.li>
                        ))}
                    </ul>
                )}
                <Pagination meta={inbox.data?.meta} onPage={setPage} />
            </Card>

            <Modal
                open={!!open}
                onClose={() => setOpen(null)}
                drawer
                title={open?.subject}
                description={open ? `From ${open.name} · ${formatDate(open.created_at)}` : undefined}
                footer={
                    open ? (
                        <>
                            <Button variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(open)}>
                                Delete
                            </Button>
                            <a
                                href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}
                                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-gradient px-5 text-sm font-medium text-white shadow-glow transition hover:brightness-110"
                            >
                                <Reply className="size-4" /> Reply by email
                            </a>
                        </>
                    ) : undefined
                }
            >
                {open && (
                    <div className="space-y-6">
                        <DetailList
                            items={[
                                ['Name', open.name],
                                ['Email', open.email],
                                ['Received', formatDate(open.created_at)],
                                ['IP address', open.ip_address],
                                ['Status', open.read_at ? <span className="inline-flex items-center gap-1.5 text-ink-200"><MailOpen className="size-3.5" /> Read</span> : <span className="inline-flex items-center gap-1.5 text-brand-200"><Mail className="size-3.5" /> New</span>],
                            ]}
                        />
                        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm leading-relaxed whitespace-pre-wrap text-ink-100">{open.message}</div>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={!!toDelete}
                title="Delete message?"
                description="The message is removed permanently."
                confirmLabel="Delete"
                tone="danger"
                onConfirm={remove}
                onClose={() => setToDelete(null)}
            />
        </div>
    );
}
