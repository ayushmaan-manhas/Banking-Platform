import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import {
    ArrowRight,
    Ban,
    Calculator,
    CircleCheck,
    Database,
    Fingerprint,
    Hourglass,
    Layers,
    Mail,
    Monitor,
    ReceiptText,
    Scale,
    Server,
    ShieldCheck,
    Smartphone,
    UserCheck,
    Workflow,
    type LucideIcon,
} from 'lucide-react';
import { Aurora } from '@/components/marketing/Aurora';
import { Magnetic } from '@/components/marketing/Magnetic';
import { EASE_OUT, revealProps } from '@/components/marketing/motion';
import { Eyebrow, SectionHeading } from '@/components/marketing/SectionHeading';
import { SplitText } from '@/components/marketing/SplitText';
import { SpotlightCard } from '@/components/marketing/SpotlightCard';
import { ButtonLink } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export default function About() {
    return (
        <div className="relative">
            <AboutHero />
            <Principles />
            <Architecture />
            <PaymentLifecycle />
            <Stack />
            <AboutCta />
        </div>
    );
}

function AboutHero() {
    return (
        <section className="noise relative isolate overflow-hidden px-6 pt-36 pb-20 sm:pt-44 sm:pb-28">
            <Aurora className="-z-10 opacity-70" />
            <div className="grid-lines absolute inset-0 -z-10" />
            <div className="mx-auto max-w-5xl">
                <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE_OUT }}>
                    <Eyebrow>About BankTech</Eyebrow>
                </motion.div>
                <SplitText
                    as="h1"
                    delay={0.1}
                    className="mt-6 font-display text-[clamp(2.5rem,6.5vw,5rem)] leading-[1.04] font-semibold tracking-tight text-white"
                    lines={[[{ text: 'A bank you can read' }], [{ text: 'end to end.', className: 'text-gradient' }]]}
                />
                <motion.p
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.55, duration: 0.9, ease: EASE_OUT }}
                    className="mt-8 max-w-2xl text-lg leading-relaxed text-pretty text-ink-300"
                >
                    BankTech is a full banking platform: a Laravel API that serves a web app and mobile clients alike, and the React front end you are looking at. There is no
                    banking-as-a-service provider behind it. Accounts, IBANs, cards, the ledger and every approval are implemented here, in one codebase.
                </motion.p>
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7, duration: 0.9, ease: EASE_OUT }}
                    className="glass mt-10 flex max-w-2xl items-start gap-4 rounded-2xl p-5"
                >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning-400/15 text-warning-400">
                        <Ban className="size-5" />
                    </span>
                    <p className="text-sm leading-relaxed text-ink-200">
                        <span className="font-semibold text-white">A portfolio project, not a licensed bank.</span> It behaves like one, with applications, approvals, payments and
                        cards, but no real money moves and no real card numbers are issued.
                    </p>
                </motion.div>
            </div>
        </section>
    );
}

const PRINCIPLES: { icon: LucideIcon; title: string; body: string }[] = [
    {
        icon: Scale,
        title: 'The ledger is the truth',
        body: 'Balances are never edited directly. Every movement is a set of ledger entries in integer cents that sum to zero, written inside one database transaction.',
    },
    {
        icon: ShieldCheck,
        title: 'Secure by default',
        body: 'Short-lived RS256 access tokens, single-use refresh tokens with theft detection, and a PIN-unlocked action token in front of every payment.',
    },
    {
        icon: UserCheck,
        title: 'People approve, not scripts',
        body: 'Applications, cards, payees and payments go through an admin who can approve, reject or cancel, and every decision is written to an audit log.',
    },
    {
        icon: ReceiptText,
        title: 'No surprise fees',
        body: 'Fees are set per payment type by the bank and shown in the quote before you confirm. What the quote says is what leaves your account.',
    },
];

function Principles() {
    return (
        <section className="px-6 py-24">
            <div className="mx-auto max-w-7xl">
                <SectionHeading eyebrow="What we believe" title="Four rules the whole product follows" />
                <div className="mt-14 grid gap-5 sm:grid-cols-2">
                    {PRINCIPLES.map((p, i) => (
                        <motion.div key={p.title} {...revealProps(i * 0.08)}>
                            <SpotlightCard className="h-full" contentClassName="p-7 sm:p-8">
                                <div className="flex items-center gap-4">
                                    <span className="grid size-12 place-items-center rounded-2xl bg-brand-gradient shadow-glow">
                                        <p.icon className="size-5.5 text-white" />
                                    </span>
                                    <span className="font-display text-sm text-ink-500 tabular-nums">0{i + 1}</span>
                                </div>
                                <h3 className="mt-6 font-display text-2xl font-semibold text-white">{p.title}</h3>
                                <p className="mt-3 leading-relaxed text-ink-300">{p.body}</p>
                            </SpotlightCard>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

type Node = { icon: LucideIcon; title: string; lines: string[] };

const LAYERS: { label: string; nodes: Node[] }[] = [
    {
        label: 'Clients',
        nodes: [
            { icon: Monitor, title: 'Web app', lines: ['React 19 single-page app', 'Refresh token in an httpOnly cookie'] },
            { icon: Smartphone, title: 'Mobile app', lines: ['Any HTTP client', 'Refresh token in the JSON body'] },
        ],
    },
    {
        label: 'API',
        nodes: [{ icon: Server, title: 'Laravel 12 · /api/v1', lines: ['RS256 JWT guard + JWKS', 'Form requests and API resources', 'Rate limits, idempotency keys'] }],
    },
    {
        label: 'Domain',
        nodes: [
            { icon: Layers, title: 'Services', lines: ['Accounts and IBANs', 'Ledger and holds', 'Payments, fees, cards'] },
            { icon: Workflow, title: 'Back office', lines: ['Approvals and audit log', 'Queued mail and notifications'] },
        ],
    },
    {
        label: 'Storage',
        nodes: [{ icon: Database, title: 'MySQL · InnoDB', lines: ['Transactions and row locks', 'Unique indexes as guards', 'Database queue'] }],
    },
];

function Architecture() {
    return (
        <section className="relative px-6 py-24">
            <div className="mx-auto max-w-7xl">
                <SectionHeading
                    eyebrow="Architecture"
                    title="One API, four layers"
                    description="Thin controllers, services that own the rules, and a database that enforces the invariants the code relies on."
                />
                <div className="mt-16 flex flex-col items-stretch gap-0 lg:flex-row lg:items-center">
                    {LAYERS.map((layer, li) => (
                        <div key={layer.label} className="contents">
                            <motion.div {...revealProps(li * 0.12)} className="flex-1">
                                <div className="mb-3 text-center text-[11px] font-semibold tracking-[0.2em] text-ink-400 uppercase">{layer.label}</div>
                                <div className="space-y-3">
                                    {layer.nodes.map((node) => (
                                        <div key={node.title} className={cn('glass rounded-2xl p-4', layer.label === 'API' && 'border-brand-400/30 bg-brand-500/[0.08]')}>
                                            <div className="flex items-center gap-2.5">
                                                <node.icon className="size-4.5 text-aqua-300" />
                                                <span className="font-medium text-white">{node.title}</span>
                                            </div>
                                            <ul className="mt-2 space-y-1 text-xs text-ink-300">
                                                {node.lines.map((line) => (
                                                    <li key={line}>{line}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                            {li < LAYERS.length - 1 && (
                                <div aria-hidden className="flex justify-center py-3 lg:px-3 lg:py-0">
                                    <span className="bt-flow-y block h-10 w-px lg:hidden" />
                                    <span className="bt-flow-x hidden h-px w-12 lg:block" />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

const LIFECYCLE: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: Calculator, title: 'Quote', body: 'You choose a payee, a rail and an amount. The API returns the fee and the total before anything moves.' },
    { icon: Fingerprint, title: 'Step-up', body: 'You enter your PIN and receive an action token that is valid for five minutes, for this one action, once.' },
    {
        icon: Hourglass,
        title: 'Hold',
        body: 'The payment is created as pending and the amount plus fee is reserved on your account. An Idempotency-Key makes a retried request safe.',
    },
    {
        icon: UserCheck,
        title: 'Review',
        body: 'Small internal transfers are approved automatically. Everything else waits for an admin to approve, reject or cancel. You can cancel while it is pending.',
    },
    {
        icon: CircleCheck,
        title: 'Settle',
        body: 'On approval the hold becomes balanced ledger entries. On rejection or cancellation the hold is released and nothing is charged.',
    },
    { icon: Mail, title: 'Notify', body: 'You are notified when a decision is made, and the movement shows up in your transaction history with its final status.' },
];

function PaymentLifecycle() {
    const ref = useRef<HTMLOListElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
    const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.001 });

    return (
        <section className="px-6 py-24">
            <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.8fr_1.2fr]">
                <div className="lg:sticky lg:top-32 lg:self-start">
                    <SectionHeading
                        align="left"
                        eyebrow="Life of a payment"
                        title="Six steps between you and the money arriving"
                        description="Each step exists for a reason: you see the cost, prove it is you, the money is reserved, a person can intervene, and the books always balance."
                    />
                </div>
                <ol ref={ref} className="relative space-y-10 pl-14">
                    <span aria-hidden className="absolute top-2 bottom-2 left-[19px] w-px bg-white/10" />
                    <motion.span aria-hidden className="absolute top-2 bottom-2 left-[19px] w-px origin-top bg-linear-to-b from-brand-400 to-aqua-400" style={{ scaleY }} />
                    {LIFECYCLE.map((step, i) => (
                        <motion.li key={step.title} {...revealProps(0, 24)} className="relative">
                            <span className="absolute top-0 -left-14 grid size-10 place-items-center rounded-xl border border-white/10 bg-ink-900 text-brand-200">
                                <step.icon className="size-4.5" />
                            </span>
                            <div className="text-xs font-semibold tracking-[0.18em] text-ink-500 uppercase">Step {i + 1}</div>
                            <h3 className="mt-1 font-display text-xl font-semibold text-white">{step.title}</h3>
                            <p className="mt-2 leading-relaxed text-ink-300">{step.body}</p>
                        </motion.li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

const STACK: { group: string; items: string[] }[] = [
    { group: 'Backend', items: ['Laravel 12', 'PHP 8.3', 'MySQL · InnoDB', 'RS256 JWT + JWKS', 'Queued mail', 'PHPUnit'] },
    { group: 'Frontend', items: ['React 19', 'TypeScript', 'Tailwind CSS v4', 'TanStack Query', 'Motion + GSAP', 'Lenis'] },
];

function Stack() {
    return (
        <section className="px-6 py-24">
            <div className="mx-auto max-w-5xl">
                <SectionHeading eyebrow="Built with" title="A boring stack, used carefully" description="Well-known tools, so the interesting parts are the decisions, not the dependencies." />
                <div className="mt-14 grid gap-5 md:grid-cols-2">
                    {STACK.map((column, ci) => (
                        <motion.div key={column.group} {...revealProps(ci * 0.1)} className="glass rounded-3xl p-7">
                            <h3 className="text-xs font-semibold tracking-[0.2em] text-ink-400 uppercase">{column.group}</h3>
                            <ul className="mt-5 flex flex-wrap gap-2">
                                {column.items.map((item, i) => (
                                    <motion.li
                                        key={item}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        whileInView={{ opacity: 1, scale: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.15 + i * 0.05, ease: EASE_OUT, duration: 0.5 }}
                                        className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-sm text-ink-100"
                                    >
                                        {item}
                                    </motion.li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function AboutCta() {
    return (
        <section className="px-6 pt-8 pb-16">
            <motion.div {...revealProps()} className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-3xl border border-white/10 bg-white/[0.03] p-8 sm:flex-row sm:items-center sm:p-10">
                <div>
                    <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">See it from the inside.</h2>
                    <p className="mt-2 text-ink-300">Apply for an account, or ask us anything about how it works.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Magnetic>
                        <ButtonLink to="/register" className="group">
                            Open an account
                            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                        </ButtonLink>
                    </Magnetic>
                    <ButtonLink to="/contact" variant="secondary">
                        Contact us
                    </ButtonLink>
                </div>
            </motion.div>
        </section>
    );
}
