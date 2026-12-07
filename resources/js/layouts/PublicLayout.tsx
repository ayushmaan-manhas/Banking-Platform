import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import Lenis from 'lenis';
import { ArrowRight, LayoutDashboard, Menu, X } from 'lucide-react';
import '../../css/marketing.css';
import { Aurora } from '@/components/marketing/Aurora';
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/components/marketing/gsap';
import { Logo } from '@/components/marketing/Logo';
import { EASE_OUT } from '@/components/marketing/motion';
import { getLenis, lockScroll, scrollToTarget, setLenis } from '@/components/marketing/smooth-scroll';
import { ButtonLink } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

const LINKS = [
    { to: '/', label: 'Home', end: true },
    { to: '/about', label: 'About', end: false },
    { to: '/contact', label: 'Contact', end: false },
];

/** Wait for a lazily rendered element (e.g. "#how-it-works") before scrolling to it. */
function scrollToHashWhenReady(hash: string): () => void {
    let frame = 0;
    let tries = 0;
    const attempt = () => {
        if (document.querySelector(hash)) {
            ScrollTrigger.refresh();
            scrollToTarget(hash);
        } else if (tries++ < 90) {
            frame = requestAnimationFrame(attempt);
        }
    };
    frame = requestAnimationFrame(attempt);
    return () => cancelAnimationFrame(frame);
}

export default function PublicLayout() {
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    // Smooth scrolling. Lenis is driven by GSAP's ticker so Lenis and ScrollTrigger share one frame loop.
    useEffect(() => {
        if (prefersReducedMotion()) return;
        const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
        setLenis(lenis);
        lenis.on('scroll', ScrollTrigger.update);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        return () => {
            gsap.ticker.remove(tick);
            gsap.ticker.lagSmoothing(500, 33);
            lenis.destroy();
            setLenis(null);
        };
    }, []);

    // New page: close the menu, go to the top (or to the #hash) and re-measure scroll triggers.
    useEffect(() => {
        setMenuOpen(false);
        if (location.hash) return scrollToHashWhenReady(location.hash);

        const lenis = getLenis();
        if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
        else window.scrollTo(0, 0);
        const id = window.setTimeout(() => ScrollTrigger.refresh(), 350);
        return () => window.clearTimeout(id);
    }, [location.pathname, location.hash]);

    useEffect(() => {
        lockScroll(menuOpen);
        if (!menuOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [menuOpen]);

    useEffect(() => () => lockScroll(false), []);

    return (
        <MotionConfig reducedMotion="user">
            <div className="relative min-h-svh overflow-x-clip bg-ink-950 text-ink-100">
                <a href="#main" className="sr-only z-[70] rounded-lg bg-white px-4 py-2 text-ink-950 focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
                    Skip to content
                </a>
                <ScrollProgress />
                <Nav menuOpen={menuOpen} onToggle={() => setMenuOpen((open) => !open)} />
                <MobileMenu open={menuOpen} />

                <motion.main id="main" key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
                    <Outlet />
                </motion.main>

                <Footer />
            </div>
        </MotionConfig>
    );
}

function ScrollProgress() {
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
    return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-brand-gradient" style={{ scaleX }} />;
}

function AccountActions({ size = 'sm', stacked = false }: { size?: 'sm' | 'lg'; stacked?: boolean }) {
    const { user } = useAuth();
    if (user) {
        return (
            <ButtonLink to={user.role === 'admin' ? '/admin' : '/app'} size={size} icon={<LayoutDashboard className="size-4" />} className={cn(stacked && 'w-full')}>
                Open dashboard
            </ButtonLink>
        );
    }
    return (
        <>
            <ButtonLink to="/login" variant={stacked ? 'secondary' : 'ghost'} size={size} className={cn(stacked && 'w-full')}>
                Sign in
            </ButtonLink>
            <ButtonLink to="/register" size={size} className={cn('group', stacked && 'w-full')}>
                Open an account
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </ButtonLink>
        </>
    );
}

function Nav({ menuOpen, onToggle }: { menuOpen: boolean; onToggle: () => void }) {
    const { scrollY } = useScroll();
    const [scrolled, setScrolled] = useState(false);
    const [hidden, setHidden] = useState(false);

    // Condense into a glass pill after the first scroll; hide while reading down, show on scroll up.
    useMotionValueEvent(scrollY, 'change', (y) => {
        const previous = scrollY.getPrevious() ?? 0;
        setScrolled(y > 24);
        setHidden(y > previous && y > 360);
    });

    return (
        <motion.header
            className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6"
            animate={{ y: hidden && !menuOpen ? '-130%' : '0%' }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
        >
            <nav
                aria-label="Main"
                className={cn(
                    'mx-auto flex items-center justify-between gap-4 rounded-2xl transition-[max-width,padding,background-color,border-color,box-shadow] duration-500',
                    scrolled && !menuOpen ? 'glass max-w-5xl px-3 py-2 sm:px-4' : 'max-w-7xl border border-transparent px-2 py-3 sm:px-4',
                )}
            >
                <Link to="/" aria-label="BankTech home" className="rounded-xl">
                    <Logo />
                </Link>

                <div className="hidden items-center gap-1 md:flex">
                    {LINKS.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            end={link.end}
                            className={({ isActive }) => cn('relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors', isActive ? 'text-white' : 'text-ink-300 hover:text-white')}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && (
                                        <motion.span
                                            layoutId="bt-nav-pill"
                                            className="absolute inset-0 rounded-lg bg-white/[0.07] ring-1 ring-white/10"
                                            transition={{ type: 'spring', damping: 30, stiffness: 380 }}
                                        />
                                    )}
                                    <span className="relative">{link.label}</span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </div>

                <div className="hidden items-center gap-2 md:flex">
                    <AccountActions />
                </div>

                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-menu"
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    className="relative grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-white md:hidden"
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.span key={menuOpen ? 'x' : 'menu'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                        </motion.span>
                    </AnimatePresence>
                </button>
            </nav>
        </motion.header>
    );
}

function MobileMenu({ open }: { open: boolean }) {
    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    id="mobile-menu"
                    className="fixed inset-0 z-40 md:hidden"
                    initial={{ clipPath: 'circle(0% at 92% 44px)' }}
                    animate={{ clipPath: 'circle(150% at 92% 44px)' }}
                    exit={{ clipPath: 'circle(0% at 92% 44px)' }}
                    transition={{ duration: 0.6, ease: EASE_OUT }}
                >
                    <div className="absolute inset-0 bg-ink-950/95 backdrop-blur-xl" />
                    <Aurora className="opacity-60" />
                    <div className="relative flex h-full flex-col justify-between px-6 pt-28 pb-10">
                        <ul className="space-y-1">
                            {LINKS.map((link, i) => (
                                <motion.li key={link.to} initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ delay: 0.15 + i * 0.07, ease: EASE_OUT, duration: 0.6 }}>
                                    <NavLink
                                        to={link.to}
                                        end={link.end}
                                        className={({ isActive }) => cn('flex items-center justify-between py-3 font-display text-4xl font-semibold tracking-tight', isActive ? 'text-gradient' : 'text-white')}
                                    >
                                        {link.label}
                                        <ArrowRight className="size-6 text-ink-400" />
                                    </NavLink>
                                </motion.li>
                            ))}
                        </ul>
                        <motion.div className="flex flex-col gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6, ease: EASE_OUT }}>
                            <AccountActions size="lg" stacked />
                            <p className="pt-3 text-center text-xs text-ink-400">BankTech is a portfolio project, not a licensed bank.</p>
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

const FOOTER_COLUMNS = [
    {
        title: 'Product',
        links: [
            { label: 'Features', to: '/#features' },
            { label: 'How it works', to: '/#how-it-works' },
            { label: 'Security', to: '/#security' },
        ],
    },
    {
        title: 'Company',
        links: [
            { label: 'About', to: '/about' },
            { label: 'Contact', to: '/contact' },
        ],
    },
    {
        title: 'Access',
        links: [
            { label: 'Sign in', to: '/login' },
            { label: 'Open an account', to: '/register' },
        ],
    },
];

function Footer() {
    return (
        <footer className="relative mt-16 overflow-hidden border-t border-white/5">
            <div className="relative z-10 mx-auto max-w-7xl px-6 pt-16 pb-10">
                <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
                    <div className="max-w-sm">
                        <Logo />
                        <p className="mt-5 text-sm leading-relaxed text-ink-300">
                            Euro accounts, SEPA and SWIFT payments, virtual cards and a double-entry ledger, with every approval made by people on our team.
                        </p>
                    </div>
                    {FOOTER_COLUMNS.map((column) => (
                        <div key={column.title}>
                            <h3 className="text-xs font-semibold tracking-[0.18em] text-ink-400 uppercase">{column.title}</h3>
                            <ul className="mt-4 space-y-2.5">
                                {column.links.map((link) => (
                                    <li key={link.to}>
                                        <Link to={link.to} className="text-sm text-ink-200 transition-colors hover:text-white">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="mt-14 flex flex-col gap-3 border-t border-white/5 pt-6 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                        © {new Date().getFullYear()} BankTech. BankTech is a portfolio project, not a licensed bank. No real money moves.
                    </p>
                    <p>Laravel 12 · React 19 · MySQL</p>
                </div>
            </div>

            {/* Oversized wordmark sinking into the page edge. */}
            <div aria-hidden className="pointer-events-none -mt-6 flex justify-center select-none">
                <span className="translate-y-[28%] bg-linear-to-b from-white/[0.09] to-transparent bg-clip-text font-display text-[22vw] leading-none font-bold tracking-tighter text-transparent">
                    BankTech
                </span>
            </div>
        </footer>
    );
}
