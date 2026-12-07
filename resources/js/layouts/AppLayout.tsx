import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { toast } from 'sonner';
import {
    ArrowLeftRight,
    Banknote,
    Bell,
    ChevronDown,
    CreditCard,
    FileClock,
    Gauge,
    Inbox,
    LayoutDashboard,
    LifeBuoy,
    LogOut,
    Megaphone,
    Menu,
    Receipt,
    Send,
    Settings,
    SlidersHorizontal,
    UserCheck,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import { Logo } from '@/components/marketing/Logo';
import { NotificationBell } from '@/components/app/NotificationBell';
import { api, type Paginated } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useUnreadCount } from '@/lib/queries';
import type { AppNotification } from '@/lib/types';
import { cn, initials } from '@/lib/utils';

type Area = 'customer' | 'admin';
type QueueKey = 'registrations' | 'transactions' | 'payees' | 'cards' | 'tickets' | 'messages';
type NavItem = { to: string; label: string; icon: ComponentType<{ className?: string }>; end?: boolean; queue?: QueueKey };
type NavGroup = { title?: string; items: NavItem[] };

const CUSTOMER_NAV: NavGroup[] = [
    {
        items: [
            { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
            { to: '/app/accounts', label: 'Accounts', icon: Wallet },
            { to: '/app/transactions', label: 'Transactions', icon: ArrowLeftRight },
            { to: '/app/send', label: 'Send money', icon: Send },
            { to: '/app/payees', label: 'Payees', icon: Users },
            { to: '/app/cards', label: 'Cards', icon: CreditCard },
        ],
    },
    {
        title: 'Help',
        items: [
            { to: '/app/support', label: 'Support', icon: LifeBuoy },
            { to: '/app/notifications', label: 'Notifications', icon: Bell },
            { to: '/app/settings', label: 'Settings', icon: Settings },
        ],
    },
];

const ADMIN_NAV: NavGroup[] = [
    {
        items: [{ to: '/admin', label: 'Dashboard', icon: Gauge, end: true }],
    },
    {
        title: 'Review queues',
        items: [
            { to: '/admin/registrations', label: 'Registrations', icon: UserCheck, queue: 'registrations' },
            { to: '/admin/transactions', label: 'Transactions', icon: ArrowLeftRight, queue: 'transactions' },
            { to: '/admin/payees', label: 'Payees', icon: Users, queue: 'payees' },
            { to: '/admin/cards', label: 'Cards', icon: CreditCard, queue: 'cards' },
        ],
    },
    {
        title: 'Banking',
        items: [
            { to: '/admin/customers', label: 'Customers', icon: Users },
            { to: '/admin/accounts', label: 'Accounts', icon: Banknote },
            { to: '/admin/fees', label: 'Fees & limits', icon: SlidersHorizontal },
        ],
    },
    {
        title: 'Engagement',
        items: [
            { to: '/admin/tickets', label: 'Support tickets', icon: LifeBuoy, queue: 'tickets' },
            { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
            { to: '/admin/messages', label: 'Contact inbox', icon: Inbox, queue: 'messages' },
        ],
    },
    {
        title: 'Compliance',
        items: [
            { to: '/admin/audit', label: 'Audit log', icon: FileClock },
            { to: '/admin/settings', label: 'My profile', icon: Settings },
        ],
    },
];

/** Admin sidebar badges: one cheap endpoint polled every 30 s. */
function useQueues(enabled: boolean) {
    return useQuery({
        queryKey: ['admin', 'queues'],
        queryFn: async () => (await api.get<Record<QueueKey, number>>('/admin/queues')).data,
        refetchInterval: 30_000,
        enabled,
    });
}

/**
 * When the unread count goes up while the portal is open (an admin announcement, a payment
 * received, a ticket reply), surface the newest item as a toast as well as on the bell.
 */
function useNotificationToasts(base: string) {
    const unread = useUnreadCount();
    const previous = useRef<number | undefined>(undefined);
    const navigate = useNavigate();

    useEffect(() => {
        const count = unread.data;
        if (count === undefined) return;
        const before = previous.current;
        previous.current = count;
        if (before === undefined || count <= before) return;

        void api.get<Paginated<AppNotification>>('/notifications', { params: { per_page: 1 } }).then((res) => {
            const latest = res.data.data[0];
            if (!latest || latest.read_at) return;
            const show = latest.level === 'danger' ? toast.error : latest.level === 'warning' ? toast.warning : latest.level === 'success' ? toast.success : toast.info;
            show(latest.title, {
                description: latest.body,
                action: { label: 'Open', onClick: () => navigate(latest.link ?? `${base}/notifications`) },
            });
        });
    }, [unread.data, base, navigate]);
}

export default function AppLayout({ area }: { area: Area }) {
    const location = useLocation();
    const [drawer, setDrawer] = useState(false);
    const base = area === 'admin' ? '/admin' : '/app';
    const nav = area === 'admin' ? ADMIN_NAV : CUSTOMER_NAV;
    const queues = useQueues(area === 'admin');

    useNotificationToasts(base);

    useEffect(() => {
        setDrawer(false);
        window.scrollTo(0, 0);
    }, [location.pathname]);

    useEffect(() => {
        if (!drawer) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [drawer]);

    return (
        <MotionConfig reducedMotion="user">
            <div className="relative min-h-svh bg-ink-950 text-ink-100">
                <Backdrop />

                <a href="#portal-main" className="sr-only z-[70] rounded-lg bg-white px-4 py-2 text-ink-950 focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
                    Skip to content
                </a>

                {/* Desktop sidebar */}
                <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/5 bg-ink-950/60 backdrop-blur-xl lg:block">
                    <Sidebar area={area} nav={nav} queues={queues.data} />
                </aside>

                {/* Mobile drawer */}
                <AnimatePresence>
                    {drawer && (
                        <div className="fixed inset-0 z-50 lg:hidden">
                            <motion.div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
                            <motion.aside
                                className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-white/10 bg-ink-900"
                                initial={{ x: '-100%' }}
                                animate={{ x: 0 }}
                                exit={{ x: '-100%' }}
                                transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                            >
                                <button onClick={() => setDrawer(false)} className="absolute top-4 right-3 z-10 rounded-lg p-2 text-ink-300 hover:bg-white/5 hover:text-white" aria-label="Close menu">
                                    <X className="size-5" />
                                </button>
                                <Sidebar area={area} nav={nav} queues={queues.data} />
                            </motion.aside>
                        </div>
                    )}
                </AnimatePresence>

                <div className="lg:pl-64">
                    <Header area={area} base={base} onMenu={() => setDrawer(true)} />
                    <main id="portal-main" className="relative mx-auto w-full max-w-7xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
                        <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                            <Outlet />
                        </motion.div>
                    </main>
                </div>
            </div>
        </MotionConfig>
    );
}

/** Quiet colour fields + grid behind the portal (static, no per-frame cost). */
function Backdrop() {
    return (
        <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
            <div className="absolute -top-[30%] left-[20%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.13),transparent_60%)]" />
            <div className="absolute -right-[20%] -bottom-[40%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,rgb(34_211_238/0.08),transparent_60%)]" />
            <div className="grid-lines absolute inset-0 opacity-50" />
        </div>
    );
}

function Sidebar({ area, nav, queues }: { area: Area; nav: NavGroup[]; queues?: Record<QueueKey, number> }) {
    return (
        <div className="flex h-full flex-col">
            <div className="flex h-16 items-center gap-3 px-5">
                <Link to="/" aria-label="BankTech home" className="rounded-xl">
                    <Logo />
                </Link>
                {area === 'admin' && <span className="rounded-md bg-aqua-400/12 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-aqua-300 uppercase">Admin</span>}
            </div>

            {area === 'customer' && (
                <div className="px-4 pt-2 pb-1">
                    <Link
                        to="/app/send"
                        className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-medium text-white shadow-glow transition hover:brightness-110"
                    >
                        <span aria-hidden className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                        <Send className="size-4" /> Send money
                    </Link>
                </div>
            )}

            <nav aria-label="Portal" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                {nav.map((group, gi) => (
                    <div key={gi}>
                        {group.title && <div className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.16em] text-ink-500 uppercase">{group.title}</div>}
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const count = item.queue ? queues?.[item.queue] ?? 0 : 0;
                                return (
                                    <li key={item.to}>
                                        <NavLink
                                            to={item.to}
                                            end={item.end}
                                            className={({ isActive }) =>
                                                cn('relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors', isActive ? 'text-white' : 'text-ink-300 hover:bg-white/[0.04] hover:text-white')
                                            }
                                        >
                                            {({ isActive }) => (
                                                <>
                                                    {isActive && (
                                                        <motion.span
                                                            layoutId={`portal-nav-${area}`}
                                                            className="absolute inset-0 rounded-xl bg-linear-to-r from-brand-500/20 to-aqua-400/5 ring-1 ring-brand-400/25"
                                                            transition={{ type: 'spring', damping: 30, stiffness: 380 }}
                                                        />
                                                    )}
                                                    <item.icon className={cn('relative size-4.5 shrink-0', isActive ? 'text-brand-200' : 'text-ink-400')} />
                                                    <span className="relative flex-1 truncate">{item.label}</span>
                                                    {count > 0 && (
                                                        <span className="relative grid h-5 min-w-5 place-items-center rounded-full bg-warning-400/15 px-1.5 text-[11px] font-semibold text-warning-400 tabular-nums">
                                                            {count > 99 ? '99+' : count}
                                                        </span>
                                                    )}
                                                </>
                                            )}
                                        </NavLink>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="border-t border-white/5 p-4">
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-ink-400">
                    <span className="font-medium text-ink-200">Demo bank.</span> No real money moves. Every euro is tracked in a double-entry ledger.
                </div>
            </div>
        </div>
    );
}

function Header({ area, base, onMenu }: { area: Area; base: '/app' | '/admin'; onMenu: () => void }) {
    return (
        <header className="sticky top-0 z-20 border-b border-white/5 bg-ink-950/70 backdrop-blur-xl">
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
                <button onClick={onMenu} className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-white lg:hidden" aria-label="Open menu">
                    <Menu className="size-5" />
                </button>
                <Link to={base} className="lg:hidden" aria-label="Portal home">
                    <Logo compact />
                </Link>

                <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
                    {area === 'customer' && (
                        <Link to="/app/support" className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink-300 transition hover:bg-white/5 hover:text-white sm:inline-flex">
                            <LifeBuoy className="size-4" /> Help
                        </Link>
                    )}
                    <NotificationBell base={base} />
                    <UserMenu base={base} />
                </div>
            </div>
        </header>
    );
}

function UserMenu({ base }: { base: '/app' | '/admin' }) {
    const { user, logout } = useAuth();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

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

    if (!user) return null;

    const signOut = async () => {
        setOpen(false);
        await logout();
        queryClient.clear(); // nothing of this user's data survives in memory
        navigate('/login', { replace: true });
        toast.success('Signed out');
    };

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className={cn('flex items-center gap-2.5 rounded-xl py-1.5 pr-2 pl-1.5 transition hover:bg-white/5', open && 'bg-white/5')}
            >
                <span className="grid size-8 place-items-center rounded-lg bg-brand-gradient text-xs font-bold text-white">{initials(user.display_name)}</span>
                <span className="hidden max-w-40 text-left sm:block">
                    <span className="block truncate text-sm font-medium text-white">{user.display_name}</span>
                    <span className="block text-[11px] text-ink-400 capitalize">{user.role === 'admin' ? 'Administrator' : user.type}</span>
                </span>
                <ChevronDown className={cn('hidden size-4 text-ink-400 transition-transform sm:block', open && 'rotate-180')} />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 z-40 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 shadow-2xl backdrop-blur-xl"
                    >
                        <div className="border-b border-white/5 px-4 py-3">
                            <p className="truncate text-sm font-medium text-white">{user.name}</p>
                            <p className="truncate text-xs text-ink-400">{user.email}</p>
                        </div>
                        <div className="p-1.5">
                            <MenuLink to={`${base}/settings`} icon={Settings} label={base === '/admin' ? 'My profile' : 'Settings & security'} onClick={() => setOpen(false)} />
                            <MenuLink to={`${base}/notifications`} icon={Bell} label="Notifications" onClick={() => setOpen(false)} />
                            {base === '/app' && <MenuLink to="/app/support" icon={Receipt} label="Support tickets" onClick={() => setOpen(false)} />}
                            <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-danger-400 transition hover:bg-danger-500/10">
                                <LogOut className="size-4" /> Sign out
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function MenuLink({ to, icon: Icon, label, onClick }: { to: string; icon: ComponentType<{ className?: string }>; label: string; onClick: () => void }) {
    return (
        <Link to={to} onClick={onClick} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-200 transition hover:bg-white/5 hover:text-white">
            <Icon className="size-4 text-ink-400" /> {label}
        </Link>
    );
}
