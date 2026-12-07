import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import {
    ArrowRight,
    BadgeCheck,
    Check,
    CreditCard,
    Fingerprint,
    KeyRound,
    Landmark,
    Layers,
    Lock,
    ReceiptText,
    RefreshCw,
    Repeat,
    Scale,
    Send,
    ShieldCheck,
    UserCheck,
    UserPlus,
    type LucideIcon,
} from 'lucide-react';
import { Aurora } from '@/components/marketing/Aurora';
import { HeroCard } from '@/components/marketing/BankCard';
import { Counter } from '@/components/marketing/Counter';
import { gsap, ScrollTrigger } from '@/components/marketing/gsap';
import { Magnetic } from '@/components/marketing/Magnetic';
import { Marquee } from '@/components/marketing/Marquee';
import { EASE_OUT, revealProps } from '@/components/marketing/motion';
import { BeamPill, SectionHeading } from '@/components/marketing/SectionHeading';
import { scrollToTarget } from '@/components/marketing/smooth-scroll';
import { SplitText } from '@/components/marketing/SplitText';
import { SpotlightCard } from '@/components/marketing/SpotlightCard';
import { TokenInspector } from '@/components/marketing/TokenInspector';
import {
    ApprovalVisual,
    CardControlsVisual,
    CardStackVisual,
    ClientsVisual,
    IbanCheckVisual,
    IbanVisual,
    LedgerVisual,
    QuoteVisual,
    RegisterVisual,
    ReviewVisual,
    TransferVisual,
} from '@/components/marketing/visuals';
import { Button, ButtonLink } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export default function Welcome() {
    const root = useRef<HTMLDivElement>(null);

    // All GSAP scroll work for this page, scoped to the page and fully reverted on unmount.
    useLayoutEffect(() => {
        const el = root.current;
        if (!el) return;
        const q = gsap.utils.selector(el);
        const mm = gsap.matchMedia();

        mm.add({ motionOk: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 1024px)' }, (context) => {
            const { motionOk, desktop } = (context.conditions ?? {}) as { motionOk?: boolean; desktop?: boolean };
            if (!motionOk) return;

            // 1. Statement: words light up as the paragraph scrolls through the viewport.
            const statement = q<HTMLElement>('[data-statement]')[0];
            if (statement) {
                gsap.fromTo(
                    q('[data-statement-word]'),
                    { opacity: 0.14 },
                    { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 45%', scrub: true } },
                );
            }

            // 2. Parallax layers: data-speed="0.5" drifts slower than the page, negative values faster.
            q<HTMLElement>('[data-speed]').forEach((node) => {
                const speed = Number(node.dataset.speed ?? 0);
                gsap.fromTo(
                    node,
                    { yPercent: speed * 30 },
                    { yPercent: speed * -30, ease: 'none', scrollTrigger: { trigger: node, start: 'top bottom', end: 'bottom top', scrub: true } },
                );
            });

            // 3. Feature tiles rise in, in batches, as they enter.
            // onEnterBack covers visitors who land below the grid (e.g. /#security) and scroll up.
            const tiles = q('[data-bento]');
            const showTiles = (batch: Element[]) => gsap.to(batch, { opacity: 1, y: 0, rotateX: 0, stagger: 0.12, duration: 1.1, ease: 'expo.out', overwrite: true });
            gsap.set(tiles, { opacity: 0, y: 70, rotateX: -10, transformPerspective: 900 });
            ScrollTrigger.batch(tiles, { start: 'top 90%', once: true, onEnter: showTiles, onEnterBack: showTiles });

            // 4. "How it works": pin the section and scroll its panels sideways (desktop only).
            const pin = q<HTMLElement>('[data-how-pin]')[0];
            const track = q<HTMLElement>('[data-how-track]')[0];
            if (desktop && pin && track) {
                const bar = q<HTMLElement>('[data-how-progress]')[0];
                const count = q<HTMLElement>('[data-how-count]')[0];
                const panels = q<HTMLElement>('[data-how-panel]');
                const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

                const slide = gsap.to(track, {
                    x: () => -distance(),
                    ease: 'none',
                    scrollTrigger: {
                        trigger: pin,
                        pin: true,
                        start: 'top top',
                        end: () => `+=${distance()}`,
                        scrub: 0.9,
                        invalidateOnRefresh: true,
                        anticipatePin: 1,
                        onUpdate: (self) => {
                            if (bar) bar.style.transform = `scaleX(${self.progress})`;
                            if (count) count.textContent = String(Math.min(panels.length, Math.floor(self.progress * panels.length) + 1)).padStart(2, '0');
                        },
                    },
                });

                panels.forEach((panel) => {
                    const visual = panel.querySelector('[data-how-visual]');
                    if (!visual) return;
                    gsap.fromTo(
                        visual,
                        { scale: 0.86, opacity: 0.3, rotateY: -14, transformPerspective: 1000 },
                        { scale: 1, opacity: 1, rotateY: 0, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left 90%', end: 'left 35%', scrub: true } },
                    );
                });
            }
        });

        // Web fonts change line heights after first paint; re-measure once they are in.
        void document.fonts?.ready.then(() => ScrollTrigger.refresh());

        return () => mm.revert();
    }, []);

    return (
        <div ref={root} className="relative">
            <CursorGlow />
            <Hero />
            <TickerBand />
            <Statement />
            <Features />
            <HowItWorks />
            <Facts />
            <Security />
            <FinalCta />
        </div>
    );
}

/* ------------------------------------------------------------------ cursor glow */

function CursorGlow() {
    const x = useMotionValue(-1000);
    const y = useMotionValue(-1000);
    const sx = useSpring(x, { stiffness: 110, damping: 20, mass: 0.6 });
    const sy = useSpring(y, { stiffness: 110, damping: 20, mass: 0.6 });
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const fine = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
        setEnabled(fine);
        if (!fine) return;
        const onMove = (e: PointerEvent) => {
            x.set(e.clientX);
            y.set(e.clientY);
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, [x, y]);

    if (!enabled) return null;
    return (
        <motion.div
            aria-hidden
            className="pointer-events-none fixed top-[-280px] left-[-280px] z-30 size-[560px] rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.13),rgb(34_211_238/0.05)_35%,transparent_65%)] mix-blend-screen"
            style={{ x: sx, y: sy }}
        />
    );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
    const textY = useTransform(scrollYProgress, [0, 1], [0, 160]);
    const textOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);
    const cardY = useTransform(scrollYProgress, [0, 1], [0, -90]);
    const cardScale = useTransform(scrollYProgress, [0, 1], [1, 0.88]);
    const backdropY = useTransform(scrollYProgress, [0, 1], [0, 220]);

    return (
        <section ref={ref} className="noise relative isolate overflow-hidden pt-32 pb-40 sm:pt-40 lg:flex lg:min-h-svh lg:items-center lg:pt-28 lg:pb-44">
            <motion.div style={{ y: backdropY }} className="absolute inset-0 -z-10">
                <Aurora />
                <div className="grid-lines absolute inset-0" />
            </motion.div>

            <div className="mx-auto grid w-full max-w-7xl items-center gap-20 px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
                <motion.div style={{ y: textY, opacity: textOpacity }}>
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE_OUT }} className="mb-7">
                        <BeamPill>
                            <span className="size-1.5 animate-pulse rounded-full bg-success-400" />
                            EUR accounts · SEPA Instant · Virtual cards
                        </BeamPill>
                    </motion.div>

                    <SplitText
                        as="h1"
                        delay={0.15}
                        className="font-display text-[clamp(2.75rem,7vw,5.5rem)] leading-[1.02] font-semibold tracking-tight text-white"
                        lines={[[{ text: 'Banking, rebuilt' }], [{ text: 'from the ledger up.', className: 'text-gradient' }]]}
                    />

                    <motion.p
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.7, duration: 0.9, ease: EASE_OUT }}
                        className="mt-7 max-w-xl text-lg leading-relaxed text-pretty text-ink-300"
                    >
                        Euro accounts with real IBANs, SEPA and SWIFT transfers, virtual cards and a double-entry ledger. Every account, card and payment is approved by our own team,
                        not by a third-party banking API.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.85, duration: 0.9, ease: EASE_OUT }}
                        className="mt-10 flex flex-wrap items-center gap-4"
                    >
                        <Magnetic>
                            <ButtonLink to="/register" size="lg" className="group">
                                Open an account
                                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                            </ButtonLink>
                        </Magnetic>
                        <Magnetic strength={0.2}>
                            <Button variant="outline" size="lg" onClick={() => scrollToTarget('#how-it-works', 0)}>
                                See how it works
                            </Button>
                        </Magnetic>
                    </motion.div>

                    <motion.ul
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.1, duration: 1 }}
                        className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-300"
                    >
                        {['IBAN on approval', 'PIN on every payment', 'Fees shown up front'].map((item) => (
                            <li key={item} className="flex items-center gap-2">
                                <Check className="size-4 text-success-400" /> {item}
                            </li>
                        ))}
                    </motion.ul>
                </motion.div>

                {/* Outer layer follows the scroll (parallax); inner layer plays the entrance. */}
                <motion.div style={{ y: cardY, scale: cardScale }} className="relative mx-auto w-full max-w-[440px] px-4 sm:px-0">
                    <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 1.2, ease: EASE_OUT }}>
                        <HeroCard />
                    </motion.div>
                </motion.div>
            </div>

            <ScrollCue />
        </section>
    );
}

function ScrollCue() {
    return (
        <motion.button
            type="button"
            onClick={() => scrollToTarget('#ticker', -40)}
            aria-label="Scroll to content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
            className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] tracking-[0.3em] text-ink-400 uppercase lg:flex"
        >
            <span className="flex h-9 w-5.5 justify-center rounded-full border border-white/20 pt-1.5">
                <span className="bt-scroll-cue h-2 w-0.5 rounded-full bg-white/70" />
            </span>
            Scroll
        </motion.button>
    );
}

/* ------------------------------------------------------------------ ticker */

const TICKER_A = ['SEPA Credit Transfer', 'SEPA Instant', 'SWIFT', 'BankTech transfers', 'IBAN mod-97 checks', 'Virtual cards', 'Admin approvals', 'Fee quotes'];
const TICKER_B = ['RS256 JWT', 'JWKS key rotation', 'Single-use refresh tokens', 'PIN step-up', 'Idempotency keys', 'Row-level locks', 'Double-entry ledger', 'Audit trail'];

function TickerBand() {
    const word = (text: string) => <span className="font-display text-2xl font-medium whitespace-nowrap text-ink-200 sm:text-3xl">{text}</span>;
    return (
        <section id="ticker" aria-label="What BankTech covers" className="relative space-y-5 border-y border-white/5 bg-white/[0.015] py-10">
            <Marquee items={TICKER_A.map(word)} />
            <Marquee items={TICKER_B.map(word)} reverse className="opacity-60" />
        </section>
    );
}

/* ------------------------------------------------------------------ statement */

const STATEMENT = 'Most banking demos borrow someone else’s API. BankTech runs the whole thing itself: the ledger, the IBANs, the cards, the approvals, and every token that guards them.';
const HIGHLIGHT = new Set(['itself:', 'ledger,', 'IBANs,', 'cards,', 'approvals,', 'token']);

function Statement() {
    return (
        <section className="px-6 py-28 sm:py-40">
            <p data-statement className="mx-auto max-w-5xl font-display text-[clamp(1.75rem,4.2vw,3.4rem)] leading-[1.18] font-medium tracking-tight text-balance text-white">
                {STATEMENT.split(' ').map((word, i) => (
                    <span key={i} data-statement-word className={cn('mr-[0.24em] inline-block', HIGHLIGHT.has(word) && 'text-gradient')}>
                        {word}
                    </span>
                ))}
            </p>
        </section>
    );
}

/* ------------------------------------------------------------------ features (bento) */

function Bento({ className, icon: Icon, title, body, visual, wide = false }: { className?: string; icon: LucideIcon; title: string; body: string; visual: ReactNode; wide?: boolean }) {
    return (
        <div data-bento className={className}>
            <SpotlightCard className="h-full" contentClassName={cn('flex flex-col p-6 sm:p-8', wide && 'lg:grid lg:grid-cols-[0.9fr_1.4fr] lg:items-center lg:gap-12')}>
                <div>
                    <div className="grid size-11 place-items-center rounded-xl bg-white/[0.06] ring-1 ring-white/10">
                        <Icon className="size-5 text-brand-300" />
                    </div>
                    <h3 className="mt-5 font-display text-xl font-semibold text-white">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-300">{body}</p>
                </div>
                <div className={cn('mt-8 flex-1', wide && 'lg:mt-0')}>{visual}</div>
            </SpotlightCard>
        </div>
    );
}

function Features() {
    return (
        <section id="features" className="relative px-6 py-24 sm:py-32">
            <div className="mx-auto max-w-7xl">
                <SectionHeading
                    eyebrow="Everything in one place"
                    title={
                        <>
                            A complete bank, <span className="text-gradient">minus the middlemen</span>
                        </>
                    }
                    description="Accounts, cards, payments and the back office that approves them, designed together so nothing is bolted on."
                />

                <div className="mt-16 grid gap-5 lg:grid-cols-6">
                    <Bento
                        className="lg:col-span-4"
                        icon={Landmark}
                        title="Real IBANs, checked twice"
                        body="Every account is issued a valid IBAN, and every payee IBAN is checked with the ISO 7064 mod-97 rule before it is saved."
                        visual={<IbanCheckVisual />}
                    />
                    <Bento
                        className="lg:col-span-2"
                        icon={CreditCard}
                        title="Cards you control"
                        body="Request a virtual card, freeze it in a tap, set limits, and reveal the number only after your PIN."
                        visual={<CardStackVisual />}
                    />
                    <Bento
                        className="lg:col-span-2"
                        icon={ReceiptText}
                        title="Fees before you confirm"
                        body="Each payment type has a fee set by the bank. You see it, and the total, before you enter your PIN."
                        visual={<QuoteVisual />}
                    />
                    <Bento
                        className="lg:col-span-2"
                        icon={UserCheck}
                        title="People in the loop"
                        body="Our team approves, rejects or cancels payments. You can cancel your own while they are still pending."
                        visual={<ApprovalVisual />}
                    />
                    <Bento
                        className="lg:col-span-2"
                        icon={Scale}
                        title="Double-entry ledger"
                        body="Balances come from ledger entries that always sum to zero, written in integer cents under row locks."
                        visual={<LedgerVisual />}
                    />
                    <Bento
                        className="lg:col-span-6"
                        wide
                        icon={Layers}
                        title="One API, web and mobile"
                        body="The web app and any mobile client talk to the same versioned JSON API. Only the place the refresh token lives is different."
                        visual={<ClientsVisual />}
                    />
                </div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ how it works (pinned) */

const STEPS: { n: string; icon: LucideIcon; title: string; body: string; visual: ReactNode }[] = [
    {
        n: '01',
        icon: UserPlus,
        title: 'Apply in minutes',
        body: 'Tell us who you are, where you live and upload an ID document. Personal or business. Nothing is opened yet: this is a request.',
        visual: <RegisterVisual />,
    },
    {
        n: '02',
        icon: UserCheck,
        title: 'A person reviews it',
        body: 'An admin checks your application and approves or declines it. Declined applications are deleted, documents included.',
        visual: <ReviewVisual />,
    },
    {
        n: '03',
        icon: BadgeCheck,
        title: 'Your IBAN arrives by email',
        body: 'On approval we open a EUR current account with its own IBAN and email you. Sign in and set the 6-digit PIN that guards your money.',
        visual: <IbanVisual />,
    },
    {
        n: '04',
        icon: Send,
        title: 'Move money your way',
        body: 'Send to other BankTech customers, over SEPA or SEPA Instant, or worldwide with SWIFT. Small internal transfers clear at once; others wait for approval.',
        visual: <TransferVisual />,
    },
    {
        n: '05',
        icon: CreditCard,
        title: 'Cards on demand',
        body: 'Request a virtual card, freeze and unfreeze it, set spending limits, and reveal its details only after your PIN.',
        visual: <CardControlsVisual />,
    },
];

function HowItWorks() {
    return (
        <section id="how-it-works" className="relative">
            <div data-how-pin className="relative flex flex-col justify-center overflow-hidden py-24 lg:h-svh lg:py-0">
                <div aria-hidden className="pointer-events-none absolute top-1/3 -right-40 size-[520px] rounded-full bg-[radial-gradient(circle,rgb(34_211_238/0.12),transparent_65%)]" />
                <div className="mx-auto w-full max-w-7xl px-6">
                    <div className="flex flex-wrap items-end justify-between gap-6">
                        <SectionHeading
                            align="left"
                            eyebrow="How it works"
                            title="From application to first payment"
                            description="Five steps. Two of them are taken by people on our side, on purpose."
                        />
                        <div className="hidden items-center gap-4 lg:flex" aria-hidden>
                            <span data-how-count className="font-display text-sm text-white tabular-nums">
                                01
                            </span>
                            <div className="h-px w-40 overflow-hidden bg-white/10">
                                <div data-how-progress className="h-full origin-left bg-brand-gradient" style={{ transform: 'scaleX(0)' }} />
                            </div>
                            <span className="font-display text-sm text-ink-400 tabular-nums">{String(STEPS.length).padStart(2, '0')}</span>
                        </div>
                    </div>
                </div>

                <div
                    data-how-track
                    className="mt-12 flex flex-col gap-6 px-6 lg:mt-14 lg:w-max lg:flex-row lg:gap-8 lg:pr-[10vw] lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]"
                >
                    {STEPS.map((step) => (
                        <article
                            key={step.n}
                            data-how-panel
                            className="glass relative flex w-full flex-col overflow-hidden rounded-3xl p-6 sm:p-8 lg:h-[min(62vh,540px)] lg:w-[min(76vw,960px)] lg:flex-row lg:items-center lg:gap-10"
                        >
                            <div className="lg:w-[42%]">
                                <div className="bt-outline-text font-display text-7xl leading-none font-bold sm:text-8xl">{step.n}</div>
                                <div className="mt-6 flex items-center gap-3">
                                    <span className="grid size-10 place-items-center rounded-xl bg-brand-500/15 text-brand-200">
                                        <step.icon className="size-5" />
                                    </span>
                                    <h3 className="font-display text-2xl font-semibold text-white">{step.title}</h3>
                                </div>
                                <p className="mt-4 leading-relaxed text-ink-300">{step.body}</p>
                            </div>
                            <div data-how-visual className="mt-8 flex-1 lg:mt-0">
                                {step.visual}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ facts */

const FACTS: { to: number; from?: number; suffix?: string; label: string; detail: string }[] = [
    { to: 4, label: 'payment rails', detail: 'BankTech transfer, SEPA, SEPA Instant and SWIFT.' },
    { to: 15, suffix: ' min', label: 'access-token lifetime', detail: 'RS256-signed and kept in memory, never in browser storage.' },
    { to: 5, suffix: ' min', label: 'action-token lifetime', detail: 'Unlocked with your PIN and accepted for exactly one request.' },
    { to: 1, label: 'use per refresh token', detail: 'Each refresh rotates it. Replaying an old one ends the session.' },
    { to: 2, label: 'sides to every posting', detail: 'Debits and credits always balance to zero.' },
    { from: 99, to: 0, label: 'third-party banking APIs', detail: 'Accounts, IBANs, cards and approvals all run in-house.' },
];

function Facts() {
    return (
        <section className="relative px-6 py-24 sm:py-32">
            <div className="mx-auto max-w-7xl">
                <SectionHeading eyebrow="In numbers" title="Small numbers, on purpose" description="No vanity metrics. These are the rules the platform runs on." />
                <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
                    {FACTS.map((fact, i) => (
                        <motion.div key={fact.label} {...revealProps(i * 0.06, 20)} className="group relative bg-ink-950 p-8 sm:p-10">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(400px_circle_at_0%_0%,rgb(139_92_246/0.12),transparent_60%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                            <Counter to={fact.to} from={fact.from} suffix={fact.suffix} className="font-display text-6xl font-semibold tracking-tight text-gradient sm:text-7xl" />
                            <div className="mt-4 font-medium text-white">{fact.label}</div>
                            <p className="mt-1 text-sm text-ink-400">{fact.detail}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ security */

const SECURITY: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: KeyRound, title: 'RS256 tokens with key rotation', body: 'Access tokens are signed with a private RSA key. The public keys are published as JWKS, and a key id in every token makes rotation painless.' },
    { icon: RefreshCw, title: 'Refresh tokens that work once', body: 'Every refresh swaps the token. Presenting a used one is treated as theft and revokes the whole session family.' },
    { icon: Fingerprint, title: 'PIN step-up for money', body: 'Payments and card reveals need a 5-minute action token unlocked with your PIN, bound to one scope and accepted once.' },
    { icon: Repeat, title: 'Idempotent payments', body: 'Each payment carries an Idempotency-Key, so a retried request after a dropped connection can never pay twice.' },
    { icon: Lock, title: 'Locks, limits and an audit trail', body: 'Balances change under row locks taken in a fixed order, logins and PIN attempts are rate limited, and admin actions land in an append-only log.' },
];

function Security() {
    return (
        <section id="security" className="relative overflow-hidden px-6 py-24 sm:py-32">
            <div data-speed="0.6" aria-hidden className="pointer-events-none absolute top-10 -left-48 size-[560px] rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.16),transparent_65%)]" />
            <div className="relative mx-auto grid max-w-7xl gap-14 lg:grid-cols-[1fr_1.05fr] lg:items-center">
                <div>
                    <SectionHeading
                        align="left"
                        eyebrow="Security"
                        title={
                            <>
                                Every token <span className="text-gradient">earns its keep</span>
                            </>
                        }
                        description="Short-lived, single-purpose credentials, and a second factor in front of anything that moves money."
                    />
                    <ul className="mt-10 space-y-6">
                        {SECURITY.map((item, i) => (
                            <motion.li key={item.title} {...revealProps(i * 0.07, 18)} className="flex gap-4">
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-aqua-300 ring-1 ring-white/10">
                                    <item.icon className="size-5" />
                                </span>
                                <div>
                                    <h3 className="font-medium text-white">{item.title}</h3>
                                    <p className="mt-1 text-sm leading-relaxed text-ink-300">{item.body}</p>
                                </div>
                            </motion.li>
                        ))}
                    </ul>
                </div>
                <motion.div {...revealProps(0.15, 40)}>
                    <TokenInspector />
                </motion.div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ final call to action */

function FinalCta() {
    return (
        <section className="px-4 py-16 sm:px-6 sm:py-24">
            <motion.div
                {...revealProps(0, 40)}
                className="noise relative isolate mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-white/10 px-6 py-20 text-center sm:px-16 sm:py-28"
            >
                <Aurora className="-z-10" />
                <div className="grid-lines absolute inset-0 -z-10" />
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-gradient shadow-glow">
                    <ShieldCheck className="size-7 text-white" />
                </div>
                <h2 className="mx-auto mt-8 max-w-3xl font-display text-4xl font-semibold tracking-tight text-balance text-white sm:text-6xl">
                    Your account is <span className="text-gradient">one approval</span> away.
                </h2>
                <p className="mx-auto mt-6 max-w-xl text-lg text-ink-300">
                    Apply in a few minutes. A member of our team reviews every application, and you get an email the moment your IBAN is ready.
                </p>
                <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                    <Magnetic>
                        <ButtonLink to="/register" size="lg" className="group">
                            Open an account
                            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                        </ButtonLink>
                    </Magnetic>
                    <ButtonLink to="/contact" variant="secondary" size="lg">
                        Talk to us
                    </ButtonLink>
                </div>
            </motion.div>
        </section>
    );
}
