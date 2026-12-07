import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownLeft, Bell, CheckCheck, CreditCard, LifeBuoy, Megaphone, ShieldAlert, Sparkles, UserPlus, Users } from 'lucide-react';
import { api, type Paginated } from '@/lib/api';
import { useUnreadCount } from '@/lib/queries';
import type { AppNotification } from '@/lib/types';
import { cn, timeAgo } from '@/lib/utils';
import { Spinner } from '@/components/ui/PageLoader';

const KIND_ICON: Record<string, typeof Bell> = {
    announcement: Megaphone,
    transaction: ArrowDownLeft,
    card: CreditCard,
    ticket: LifeBuoy,
    payee: Users,
    registration: UserPlus,
    contact: Sparkles,
    welcome: Sparkles,
};

const LEVEL_TONE: Record<string, string> = {
    info: 'bg-aqua-400/12 text-aqua-300',
    success: 'bg-success-500/12 text-success-400',
    warning: 'bg-warning-400/12 text-warning-400',
    danger: 'bg-danger-500/12 text-danger-400',
};

export function NotificationIcon({ n, className }: { n: Pick<AppNotification, 'kind' | 'level'>; className?: string }) {
    const Icon = KIND_ICON[n.kind] ?? (n.level === 'danger' ? ShieldAlert : Bell);
    return (
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', n.kind === 'announcement' ? 'bg-brand-500/15 text-brand-200' : LEVEL_TONE[n.level] ?? LEVEL_TONE.info, className)}>
            <Icon className="size-4" />
        </span>
    );
}

/**
 * Header bell: unread badge polled every 30 s; the panel loads the latest items on open.
 * Admin announcements arrive here for every customer.
 */
export function NotificationBell({ base }: { base: '/app' | '/admin' }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const unread = useUnreadCount();

    const list = useQuery({
        queryKey: ['notifications', 'panel'],
        queryFn: async () => (await api.get<Paginated<AppNotification> & { meta: { unread: number } }>('/notifications', { params: { per_page: 8 } })).data,
        enabled: open,
    });

    const refresh = () => {
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    };

    const readOne = useMutation({ mutationFn: (id: string) => api.post(`/notifications/${id}/read`), onSuccess: refresh });
    const readAll = useMutation({ mutationFn: () => api.post('/notifications/read-all'), onSuccess: refresh });

    // A new unread count means new data: refresh the open list too.
    useEffect(() => {
        if (open) void list.refetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [unread.data]);

    useEffect(() => {
        if (!open) return;
        const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const count = unread.data ?? 0;

    const openItem = (n: AppNotification) => {
        if (!n.read_at) readOne.mutate(n.id);
        setOpen(false);
        if (n.link) navigate(n.link);
        else navigate(`${base}/notifications`);
    };

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                className={cn('relative grid size-10 place-items-center rounded-xl text-ink-200 transition hover:bg-white/5 hover:text-white', open && 'bg-white/5 text-white')}
                aria-label={`Notifications${count ? `, ${count} unread` : ''}`}
                aria-expanded={open}
            >
                <motion.span key={count} animate={count ? { rotate: [0, -14, 12, -8, 6, 0] } : {}} transition={{ duration: 0.6 }}>
                    <Bell className="size-5" />
                </motion.span>
                <AnimatePresence>
                    {count > 0 && (
                        <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-gradient px-1 text-[10px] font-bold text-white ring-2 ring-ink-950"
                        >
                            {count > 99 ? '99+' : count}
                        </motion.span>
                    )}
                </AnimatePresence>
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.18 }}
                        className="absolute right-0 z-40 mt-2 w-[min(92vw,24rem)] origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 shadow-2xl backdrop-blur-xl"
                    >
                        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
                            <div>
                                <p className="font-display text-sm font-semibold text-white">Notifications</p>
                                <p className="text-xs text-ink-400">{count ? `${count} unread` : 'You are all caught up'}</p>
                            </div>
                            {count > 0 && (
                                <button onClick={() => readAll.mutate()} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-brand-200 hover:bg-white/5">
                                    <CheckCheck className="size-3.5" /> Mark all read
                                </button>
                            )}
                        </div>

                        <div className="max-h-[60vh] overflow-y-auto">
                            {list.isLoading ? (
                                <div className="grid place-items-center py-10">
                                    <Spinner className="size-5" />
                                </div>
                            ) : !list.data?.data.length ? (
                                <div className="px-6 py-10 text-center text-sm text-ink-400">No notifications yet.</div>
                            ) : (
                                list.data.data.map((n) => (
                                    <button
                                        key={n.id}
                                        onClick={() => openItem(n)}
                                        className={cn('flex w-full gap-3 border-b border-white/5 px-4 py-3 text-left transition last:border-0 hover:bg-white/[0.04]', !n.read_at && 'bg-brand-500/[0.06]')}
                                    >
                                        <NotificationIcon n={n} />
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-2">
                                                <span className="truncate text-sm font-medium text-white">{n.title}</span>
                                                {!n.read_at && <span className="size-1.5 shrink-0 rounded-full bg-brand-400" />}
                                            </span>
                                            <span className="mt-0.5 line-clamp-2 block text-xs text-ink-300">{n.body}</span>
                                            <span className="mt-1 block text-[11px] text-ink-500">
                                                {n.kind === 'announcement' ? 'Announcement · ' : ''}
                                                {timeAgo(n.created_at)}
                                            </span>
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>

                        <button
                            onClick={() => {
                                setOpen(false);
                                navigate(`${base}/notifications`);
                            }}
                            className="block w-full border-t border-white/5 py-3 text-center text-xs font-medium text-ink-200 hover:bg-white/5 hover:text-white"
                        >
                            View all notifications
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
