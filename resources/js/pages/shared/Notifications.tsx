import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { BellOff, CheckCheck, ChevronRight } from 'lucide-react';
import { api, type Paginated } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { AppNotification } from '@/lib/types';
import { cn, formatDate, timeAgo } from '@/lib/utils';
import { Card, EmptyState, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { NotificationIcon } from '@/components/app/NotificationBell';

type Page = Paginated<AppNotification> & { meta: Paginated<AppNotification>['meta'] & { unread: number } };

/** Everything that arrived on the bell: payment events, ticket replies and admin announcements. */
export default function Notifications() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [page, setPage] = useState(1);
    const base = user?.role === 'admin' ? '/admin' : '/app';

    const list = useQuery({
        queryKey: ['notifications', 'page', filter, page],
        queryFn: async () => (await api.get<Page>('/notifications', { params: { page, per_page: 20, unread: filter === 'unread' ? 1 : undefined } })).data,
        placeholderData: keepPreviousData,
    });

    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    const readOne = useMutation({ mutationFn: (id: string) => api.post(`/notifications/${id}/read`), onSuccess: refresh });
    const readAll = useMutation({ mutationFn: () => api.post('/notifications/read-all'), onSuccess: refresh });

    const unread = list.data?.meta.unread ?? 0;

    const open = (n: AppNotification) => {
        if (!n.read_at) readOne.mutate(n.id);
        if (n.link && n.link.startsWith(base)) navigate(n.link);
    };

    return (
        <div>
            <PageHeader
                eyebrow="Inbox"
                title="Notifications"
                description={user?.role === 'admin' ? 'Alerts about new applications, tickets and messages.' : 'Payment updates, replies from support and announcements from BankTech.'}
                actions={
                    unread > 0 && (
                        <Button variant="secondary" icon={<CheckCheck className="size-4" />} onClick={() => readAll.mutate()} loading={readAll.isPending}>
                            Mark all as read
                        </Button>
                    )
                }
            />

            <div className="mb-4">
                <Tabs
                    value={filter}
                    onChange={(v) => {
                        setFilter(v);
                        setPage(1);
                    }}
                    items={[
                        { value: 'all', label: 'All' },
                        { value: 'unread', label: 'Unread', count: unread },
                    ]}
                />
            </div>

            <Card className="overflow-hidden">
                {list.isLoading ? (
                    <div className="space-y-2 p-4">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-16" />
                        ))}
                    </div>
                ) : list.data?.data.length === 0 ? (
                    <EmptyState icon={<BellOff className="size-6" />} title={filter === 'unread' ? 'Nothing unread' : 'No notifications yet'} description="You are all caught up." />
                ) : (
                    <ul>
                        <AnimatePresence initial={false}>
                            {list.data?.data.map((n, i) => (
                                <motion.li
                                    key={n.id}
                                    layout
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: Math.min(i, 10) * 0.025 }}
                                    className="border-b border-white/5 last:border-0"
                                >
                                    <button
                                        onClick={() => open(n)}
                                        className={cn('group flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-white/[0.03] sm:px-6', !n.read_at && 'bg-brand-500/[0.05]')}
                                    >
                                        <NotificationIcon n={n} className="mt-0.5" />
                                        <span className="min-w-0 flex-1">
                                            <span className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-medium text-white">{n.title}</span>
                                                {n.kind === 'announcement' && <Badge tone="brand">Announcement</Badge>}
                                                {!n.read_at && <span className="size-2 rounded-full bg-brand-400" aria-label="Unread" />}
                                            </span>
                                            <span className="mt-1 block text-sm whitespace-pre-line text-ink-300">{n.body}</span>
                                            <span className="mt-1.5 block text-xs text-ink-500" title={formatDate(n.created_at)}>
                                                {timeAgo(n.created_at)}
                                            </span>
                                        </span>
                                        {n.link && <ChevronRight className="mt-2 size-4 shrink-0 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-white" />}
                                    </button>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                )}
                <Pagination meta={list.data?.meta} onPage={setPage} />
            </Card>
        </div>
    );
}
