import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { ChevronDown, CircleCheck, Inbox, LogIn, Mail, MessageSquare, Send, ShieldAlert, type LucideIcon } from 'lucide-react';
import { Aurora } from '@/components/marketing/Aurora';
import { EASE_OUT, revealProps } from '@/components/marketing/motion';
import { Eyebrow, SectionHeading } from '@/components/marketing/SectionHeading';
import { SplitText } from '@/components/marketing/SplitText';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { cn } from '@/lib/utils';

const schema = z.object({
    name: z.string().trim().min(2, 'Tell us your name').max(100, 'Keep it under 100 characters'),
    email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address').max(190),
    subject: z.string().trim().min(3, 'Add a short subject').max(150, 'Keep the subject under 150 characters'),
    message: z.string().trim().min(10, 'Write at least a sentence (10 characters)').max(5000, 'Keep it under 5,000 characters'),
});

type ContactValues = z.infer<typeof schema>;

export default function Contact() {
    return (
        <div className="relative">
            <section className="noise relative isolate overflow-hidden px-6 pt-36 pb-16 sm:pt-44">
                <Aurora className="-z-10 opacity-60" />
                <div className="grid-lines absolute inset-0 -z-10" />
                <div className="mx-auto max-w-7xl">
                    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE_OUT }}>
                        <Eyebrow>Contact</Eyebrow>
                    </motion.div>
                    <SplitText
                        as="h1"
                        delay={0.1}
                        className="mt-6 max-w-4xl font-display text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.04] font-semibold tracking-tight text-white"
                        lines={[[{ text: 'Questions? Ideas?' }], [{ text: 'Write to a human.', className: 'text-gradient' }]]}
                    />
                    <motion.p
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.9, ease: EASE_OUT }}
                        className="mt-6 max-w-xl text-lg text-ink-300"
                    >
                        Messages land in the BankTech admin inbox, where a member of the team reads them and replies by email.
                    </motion.p>
                </div>
            </section>

            <section className="px-6 pb-24">
                <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.35fr_0.65fr]">
                    <motion.div {...revealProps(0.1, 30)}>
                        <ContactForm />
                    </motion.div>
                    <motion.aside {...revealProps(0.2, 30)} className="space-y-4">
                        <InfoCard icon={Inbox} title="Straight to the team">
                            Every message is stored and shown to admins in the back office, with your email so they can answer you directly.
                        </InfoCard>
                        <InfoCard icon={Mail} title="Email">
                            <a href="mailto:support@banktech.test" className="text-aqua-300 hover:underline">
                                support@banktech.test
                            </a>
                        </InfoCard>
                        <InfoCard icon={ShieldAlert} title="Never send secrets" tone="warning">
                            We will never ask for your password or PIN. Do not include them, or full card numbers, in a message.
                        </InfoCard>
                        <InfoCard icon={LogIn} title="Already a customer?">
                            Questions about a specific payment are quicker from inside the app, where we can see the transaction.
                            <div className="mt-3">
                                <ButtonLink to="/login" variant="secondary" size="sm">
                                    Sign in
                                </ButtonLink>
                            </div>
                        </InfoCard>
                    </motion.aside>
                </div>
            </section>

            <Faq />
        </div>
    );
}

function InfoCard({ icon: Icon, title, children, tone = 'default' }: { icon: LucideIcon; title: string; children: ReactNode; tone?: 'default' | 'warning' }) {
    return (
        <div className="glass flex gap-4 rounded-2xl p-5">
            <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tone === 'warning' ? 'bg-warning-400/15 text-warning-400' : 'bg-white/[0.06] text-aqua-300')}>
                <Icon className="size-5" />
            </span>
            <div className="min-w-0 text-sm leading-relaxed text-ink-300">
                <h2 className="mb-1 font-medium text-white">{title}</h2>
                {children}
            </div>
        </div>
    );
}

function ContactForm() {
    const [sent, setSent] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        setError,
        reset,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<ContactValues>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { name: '', email: '', subject: '', message: '' },
    });

    const messageLength = watch('message').length;

    const onSubmit = async (values: ContactValues) => {
        try {
            const res = await api.post<{ message: string }>('/contact', values);
            setSent(res.data.message || 'Thanks, your message is on its way.');
            reset();
        } catch (error) {
            const status = isAxiosError(error) ? error.response?.status : undefined;
            if (status === 422) {
                Object.entries(fieldErrors(error)).forEach(([field, message]) => {
                    if (field in schema.shape) setError(field as keyof ContactValues, { message });
                });
                return;
            }
            toast.error(status === 429 ? 'Too many messages. Please try again in a minute.' : errorMessage(error));
        }
    };

    return (
        <div className="glass relative overflow-hidden rounded-3xl">
            <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                    <motion.div
                        key="sent"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.4, ease: EASE_OUT }}
                        className="flex min-h-[520px] flex-col items-center justify-center px-8 py-16 text-center"
                    >
                        <motion.span
                            initial={{ scale: 0, rotate: -30 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', damping: 12, stiffness: 180, delay: 0.1 }}
                            className="grid size-20 place-items-center rounded-3xl bg-success-500/15 text-success-400 ring-1 ring-success-400/30"
                        >
                            <CircleCheck className="size-10" />
                        </motion.span>
                        <h2 className="mt-8 font-display text-3xl font-semibold text-white">Message sent</h2>
                        <p className="mt-3 max-w-md text-ink-300">{sent}</p>
                        <Button variant="secondary" className="mt-8" onClick={() => setSent(null)}>
                            Send another message
                        </Button>
                    </motion.div>
                ) : (
                    <motion.form
                        key="form"
                        noValidate
                        onSubmit={handleSubmit(onSubmit)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-5 p-6 sm:p-10"
                    >
                        <div className="flex items-center gap-3">
                            <span className="grid size-10 place-items-center rounded-xl bg-brand-gradient shadow-glow">
                                <MessageSquare className="size-5 text-white" />
                            </span>
                            <div>
                                <h2 className="font-display text-xl font-semibold text-white">Send us a message</h2>
                                <p className="text-sm text-ink-400">All fields are required.</p>
                            </div>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Input label="Your name" autoComplete="name" placeholder="Alex Morgan" error={errors.name?.message} {...register('name')} />
                            <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
                        </div>
                        <Input label="Subject" placeholder="What is it about?" error={errors.subject?.message} {...register('subject')} />
                        <Textarea
                            label="Message"
                            rows={7}
                            placeholder="Tell us a bit more…"
                            error={errors.message?.message}
                            hint={<span className="tabular-nums">{messageLength} / 5000</span>}
                            {...register('message')}
                        />
                        <div className="flex flex-col-reverse items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                            <p className="text-xs text-ink-400">We only use your email to reply to this message.</p>
                            <Button type="submit" size="lg" loading={isSubmitting} icon={<Send className="size-4" />}>
                                Send message
                            </Button>
                        </div>
                    </motion.form>
                )}
            </AnimatePresence>
        </div>
    );
}

const FAQ: { q: string; a: string }[] = [
    {
        q: 'How do I open an account?',
        a: 'Fill in the application on the “Open an account” page and upload an ID document. An admin reviews it; when it is approved you get an email and can sign in.',
    },
    {
        q: 'Why does a person have to approve my application?',
        a: 'Banks have to know their customers. Instead of an automated provider, a BankTech admin checks every application. Declined applications and their documents are deleted.',
    },
    {
        q: 'Which currencies do you support?',
        a: 'Euro only. Every account is a EUR account with its own IBAN, built for customers living in SEPA countries.',
    },
    {
        q: 'Can I send money outside Europe?',
        a: 'Yes. Besides BankTech transfers, SEPA and SEPA Instant, you can send SWIFT payments. The fee for each type is shown before you confirm.',
    },
    {
        q: 'Is this a real bank?',
        a: 'No. BankTech is a portfolio project that behaves like a bank. No real money moves and no real cards are issued.',
    },
];

function Faq() {
    const [open, setOpen] = useState<number | null>(0);
    return (
        <section className="px-6 pb-16">
            <div className="mx-auto max-w-3xl">
                <SectionHeading eyebrow="FAQ" title="Answers, before you ask" />
                <div className="mt-12 divide-y divide-white/5 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02]">
                    {FAQ.map((item, i) => {
                        const isOpen = open === i;
                        return (
                            <div key={item.q}>
                                <button
                                    type="button"
                                    onClick={() => setOpen(isOpen ? null : i)}
                                    aria-expanded={isOpen}
                                    aria-controls={`faq-${i}`}
                                    className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left transition-colors hover:bg-white/[0.02]"
                                >
                                    <span className="font-medium text-white">{item.q}</span>
                                    <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.3 }} className="shrink-0 text-ink-400">
                                        <ChevronDown className="size-5" />
                                    </motion.span>
                                </button>
                                <AnimatePresence initial={false}>
                                    {isOpen && (
                                        <motion.div
                                            id={`faq-${i}`}
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.35, ease: EASE_OUT }}
                                            className="overflow-hidden"
                                        >
                                            <p className="px-6 pb-6 leading-relaxed text-ink-300">{item.a}</p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
