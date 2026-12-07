import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useForm, type FieldError, type FieldErrors, type RefCallBack, type Resolver, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CircleAlert,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    FileText,
    Fingerprint,
    Globe,
    IdCard,
    KeyRound,
    ListChecks,
    Lock,
    Mail,
    MapPin,
    Pencil,
    Trash2,
    Upload,
    User,
    UserCheck,
    type LucideIcon,
} from 'lucide-react';
import { Aurora } from '@/components/marketing/Aurora';
import { EASE_OUT } from '@/components/marketing/motion';
import { scrollToTarget } from '@/components/marketing/smooth-scroll';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, Input, Select, type Option } from '@/components/ui/Field';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { cn } from '@/lib/utils';

/* ================================================================== form model */

type Country = { code: string; name: string; sepa: boolean };

type Values = {
    type: 'personal' | 'business';
    business_name: string;
    registration_number: string;
    vat_number: string;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    date_of_birth: string;
    nationality: string;
    street: string;
    postal_code: string;
    city: string;
    country: string;
    id_document_type: string;
    id_document_number: string;
    id_document: File | null;
    password: string;
    password_confirmation: string;
    terms: boolean;
};

const DEFAULTS: Values = {
    type: 'personal',
    business_name: '',
    registration_number: '',
    vat_number: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    nationality: '',
    street: '',
    postal_code: '',
    city: '',
    country: '',
    id_document_type: '',
    id_document_number: '',
    id_document: null,
    password: '',
    password_confirmation: '',
    terms: false,
};

const ID_TYPES: { value: string; label: string; icon: LucideIcon }[] = [
    { value: 'passport', label: 'Passport', icon: Globe },
    { value: 'national_id', label: 'National ID card', icon: IdCard },
    { value: 'driving_licence', label: 'Driving licence', icon: CreditCard },
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const FILE_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const E164 = /^\+[1-9]\d{6,14}$/;

const PASSWORD_RULES: { label: string; test: (v: string) => boolean }[] = [
    { label: 'At least 10 characters', test: (v) => v.length >= 10 },
    { label: 'A lowercase letter', test: (v) => /[a-z]/.test(v) },
    { label: 'An uppercase letter', test: (v) => /[A-Z]/.test(v) },
    { label: 'A number', test: (v) => /\d/.test(v) },
    { label: 'A symbol (e.g. # ! ?)', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const normalizePhone = (v: string) => v.replace(/[\s().-]/g, '');
const normalizeVat = (v: string) => v.replace(/\s/g, '').toUpperCase();

function isoDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Latest date of birth that is 18 today (ISO strings compare correctly as text). */
function adultCutoff(): string {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return isoDate(d);
}

const custom = z.ZodIssueCode.custom;

/* Each step validates only its own fields, so "Next" can check one step at a time. */
const typeSchema = z
    .object({ type: z.enum(['personal', 'business']), business_name: z.string(), registration_number: z.string(), vat_number: z.string() })
    .superRefine((v, ctx) => {
        if (v.type !== 'business') return;
        const name = v.business_name.trim();
        if (name.length < 2) ctx.addIssue({ code: custom, path: ['business_name'], message: 'Enter the registered business name' });
        else if (name.length > 150) ctx.addIssue({ code: custom, path: ['business_name'], message: 'Keep it under 150 characters' });
        const reg = v.registration_number.trim();
        if (reg.length < 3) ctx.addIssue({ code: custom, path: ['registration_number'], message: 'Enter the company registration number' });
        else if (reg.length > 40) ctx.addIssue({ code: custom, path: ['registration_number'], message: 'Keep it under 40 characters' });
        const vat = normalizeVat(v.vat_number);
        if (vat && !/^[A-Z]{2}[A-Z0-9]{2,13}$/.test(vat)) ctx.addIssue({ code: custom, path: ['vat_number'], message: 'Start with the country code, e.g. DE123456789' });
    });

const personalSchema = z.object({
    first_name: z.string().trim().min(1, 'Enter your first name').max(60, 'Keep it under 60 characters'),
    last_name: z.string().trim().min(1, 'Enter your last name').max(60, 'Keep it under 60 characters'),
    email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address').max(190),
    phone: z.string().refine((v) => E164.test(normalizePhone(v)), 'Use international format, e.g. +49 151 23456789'),
    date_of_birth: z
        .string()
        .min(1, 'Enter your date of birth')
        .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1900-01-01', 'Enter a valid date')
        .refine((v) => v <= adultCutoff(), 'You must be at least 18 years old'),
    nationality: z.string().min(1, 'Choose your nationality'),
});

const addressSchema = z.object({
    street: z.string().trim().min(3, 'Enter your street and house number').max(120, 'Keep it under 120 characters'),
    postal_code: z
        .string()
        .trim()
        .min(1, 'Enter your postal code')
        .regex(/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/, 'Enter a valid postal code'),
    city: z.string().trim().min(2, 'Enter your city').max(80, 'Keep it under 80 characters'),
    country: z.string().min(1, 'Choose your country of residence'),
});

const identitySchema = z.object({
    id_document_type: z.string().refine((v) => ID_TYPES.some((t) => t.value === v), 'Choose a document type'),
    id_document_number: z
        .string()
        .trim()
        .min(4, 'Enter the document number')
        .max(40, 'Keep it under 40 characters')
        .regex(/^[A-Za-z0-9 -]+$/, 'Use letters, digits, spaces or dashes only'),
    id_document: z.any().superRefine((file: unknown, ctx) => {
        if (!(file instanceof File)) {
            ctx.addIssue({ code: custom, message: 'Upload a photo or scan of your ID document' });
            return;
        }
        const allowed = FILE_TYPES.includes(file.type) || (!file.type && /\.(jpe?g|png|pdf)$/i.test(file.name));
        if (!allowed) ctx.addIssue({ code: custom, message: 'Use a JPG, PNG or PDF file' });
        else if (file.size > MAX_FILE_BYTES) ctx.addIssue({ code: custom, message: 'The file is larger than 5 MB' });
    }),
});

const securitySchema = z.object({ password: z.string(), password_confirmation: z.string() }).superRefine((v, ctx) => {
    const failed = PASSWORD_RULES.find((rule) => !rule.test(v.password));
    if (!v.password) ctx.addIssue({ code: custom, path: ['password'], message: 'Choose a password' });
    else if (failed) ctx.addIssue({ code: custom, path: ['password'], message: `Still missing: ${failed.label.toLowerCase()}` });
    else if (v.password.length > 128) ctx.addIssue({ code: custom, path: ['password'], message: 'Keep it under 128 characters' });

    if (!v.password_confirmation) ctx.addIssue({ code: custom, path: ['password_confirmation'], message: 'Repeat your password' });
    else if (v.password_confirmation !== v.password) ctx.addIssue({ code: custom, path: ['password_confirmation'], message: 'The passwords do not match' });
});

const reviewSchema = z.object({ terms: z.boolean().refine((v) => v, 'Please confirm to send your application') });

type Step = { title: string; description: string; icon: LucideIcon; schema: z.ZodTypeAny; fields: (keyof Values)[] };

const STEPS: Step[] = [
    { title: 'Account type', description: 'Personal or business', icon: Building2, schema: typeSchema, fields: ['type', 'business_name', 'registration_number', 'vat_number'] },
    {
        title: 'About you',
        description: 'Name and contact details',
        icon: User,
        schema: personalSchema,
        fields: ['first_name', 'last_name', 'email', 'phone', 'date_of_birth', 'nationality'],
    },
    { title: 'Address', description: 'Where you live', icon: MapPin, schema: addressSchema, fields: ['street', 'postal_code', 'city', 'country'] },
    { title: 'Identity', description: 'An official ID document', icon: IdCard, schema: identitySchema, fields: ['id_document_type', 'id_document_number', 'id_document'] },
    { title: 'Password', description: 'How you will sign in', icon: KeyRound, schema: securitySchema, fields: ['password', 'password_confirmation'] },
    { title: 'Review', description: 'Check and send', icon: ListChecks, schema: reviewSchema, fields: ['terms'] },
];

/** Which step owns a field, used to jump back to the step a server error belongs to. */
const STEP_OF: Record<string, number> = Object.fromEntries(STEPS.flatMap((step, i) => step.fields.map((field) => [field, i])));

function toFormData(v: Values): FormData {
    const fd = new FormData();
    // The API calls a personal account "individual".
    fd.append('type', v.type === 'business' ? 'business' : 'individual');
    if (v.type === 'business') {
        fd.append('business_name', v.business_name.trim());
        fd.append('registration_number', v.registration_number.trim());
        if (normalizeVat(v.vat_number)) fd.append('vat_number', normalizeVat(v.vat_number));
    }
    fd.append('first_name', v.first_name.trim());
    fd.append('last_name', v.last_name.trim());
    fd.append('email', v.email.trim());
    fd.append('phone', normalizePhone(v.phone));
    fd.append('date_of_birth', v.date_of_birth);
    fd.append('nationality', v.nationality);
    fd.append('street', v.street.trim());
    fd.append('postal_code', v.postal_code.trim());
    fd.append('city', v.city.trim());
    fd.append('country', v.country);
    fd.append('id_document_type', v.id_document_type);
    fd.append('id_document_number', v.id_document_number.trim());
    if (v.id_document) fd.append('id_document', v.id_document);
    fd.append('password', v.password);
    fd.append('password_confirmation', v.password_confirmation);
    fd.append('terms', '1');
    return fd;
}

function formatBytes(bytes: number): string {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/* ================================================================== page */

type Submitted = { message: string; reference: string };

export default function Register() {
    const [step, setStep] = useState(0);
    const [direction, setDirection] = useState(1);
    const [furthest, setFurthest] = useState(0);
    const [upload, setUpload] = useState<number | null>(null);
    const [submitted, setSubmitted] = useState<Submitted | null>(null);
    const stepRef = useRef(0);

    // The resolver validates whichever step is on screen (stepRef), not the whole form.
    const resolver = useCallback<Resolver<Values>>(async (values) => {
        const result = STEPS[stepRef.current].schema.safeParse(values);
        if (result.success) return { values, errors: {} };
        const errors: Record<string, FieldError> = {};
        for (const issue of result.error.issues) {
            const key = String(issue.path[0] ?? 'root');
            errors[key] ??= { type: issue.code, message: issue.message };
        }
        return { values: {}, errors: errors as FieldErrors<Values> };
    }, []);

    const form = useForm<Values>({ resolver, mode: 'onTouched', defaultValues: DEFAULTS });
    const { trigger, getValues, setError, setFocus } = form;

    const countries = useQuery({
        queryKey: ['meta', 'countries'],
        queryFn: async () => (await api.get<{ data: Country[] }>('/meta/countries')).data.data,
        staleTime: Infinity,
    });

    const go = (next: number) => {
        stepRef.current = next;
        setDirection(next >= step ? 1 : -1);
        setStep(next);
        setFurthest((f) => Math.max(f, next));
        const panel = document.getElementById('register-panel');
        if (panel && panel.getBoundingClientRect().top < 80) scrollToTarget('#register-panel');
    };

    const focusFirstError = (index: number) => {
        const field = STEPS[index].fields.find((name) => form.getFieldState(name).error);
        if (field && field !== 'type' && field !== 'id_document_type') setFocus(field);
    };

    const next = async () => {
        stepRef.current = step;
        if (await trigger(STEPS[step].fields)) go(step + 1);
        else focusFirstError(step);
    };

    /** Before sending, re-check every step (the stepper lets people jump around). */
    const validateAll = async (): Promise<boolean> => {
        for (let i = 0; i < STEPS.length; i++) {
            stepRef.current = i;
            if (!(await trigger(STEPS[i].fields))) {
                go(i);
                window.setTimeout(() => focusFirstError(i), 400);
                return false;
            }
        }
        stepRef.current = step;
        return true;
    };

    const submit = async () => {
        if (upload !== null || !(await validateAll())) return;
        setUpload(0);
        try {
            const res = await api.post<Submitted>('/registrations', toFormData(getValues()), {
                onUploadProgress: (e) => {
                    if (e.total) setUpload(Math.round((e.loaded / e.total) * 100));
                },
            });
            setSubmitted(res.data);
            scrollToTarget(0);
        } catch (error) {
            const status = isAxiosError(error) ? error.response?.status : undefined;
            const fields = fieldErrors(error);
            const names = Object.keys(fields).filter((name) => name in DEFAULTS);
            if (status === 422 && names.length > 0) {
                names.forEach((name) => setError(name as keyof Values, { type: 'server', message: fields[name] }));
                const target = Math.min(...names.map((name) => STEP_OF[name] ?? STEPS.length - 1));
                go(target);
                toast.error('Please check the highlighted fields.');
            } else if (status === 429) {
                toast.error('Too many applications from this connection. Please try again later.');
            } else {
                toast.error(errorMessage(error));
            }
        } finally {
            setUpload(null);
        }
    };

    if (submitted) return <SubmittedView result={submitted} />;

    const isLast = step === STEPS.length - 1;
    const current = STEPS[step];
    const countryList = countries.data ?? [];

    return (
        <section className="noise relative isolate overflow-hidden px-4 pt-28 pb-20 sm:px-6 sm:pt-36">
            <Aurora className="-z-10 opacity-50" />
            <div className="grid-lines absolute inset-0 -z-10" />

            <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[300px_1fr] lg:gap-12">
                {/* Sidebar: title, stepper, what happens next */}
                <motion.aside initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: EASE_OUT }} className="lg:sticky lg:top-28 lg:self-start">
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                        Open your <span className="text-gradient">BankTech</span> account
                    </h1>
                    <p className="mt-3 text-ink-300">About five minutes. Have an ID document ready.</p>

                    <ol className="relative mt-8 hidden space-y-1 lg:block">
                        <span aria-hidden className="absolute top-6 bottom-6 left-[29px] w-px bg-white/10" />
                        {STEPS.map((s, i) => {
                            const state = i < step ? 'done' : i === step ? 'current' : 'upcoming';
                            const reachable = i <= furthest && i !== step;
                            return (
                                <li key={s.title} className="relative">
                                    <button
                                        type="button"
                                        disabled={!reachable}
                                        onClick={() => go(i)}
                                        aria-current={state === 'current' ? 'step' : undefined}
                                        className={cn('relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors', reachable && 'hover:bg-white/[0.04]')}
                                    >
                                        {state === 'current' && (
                                            <motion.span layoutId="bt-step-highlight" className="absolute inset-0 rounded-xl bg-white/[0.05] ring-1 ring-white/10" transition={{ type: 'spring', damping: 30, stiffness: 350 }} />
                                        )}
                                        <span
                                            className={cn(
                                                'relative grid size-9 shrink-0 place-items-center rounded-xl border text-sm font-semibold transition-colors',
                                                state === 'done' && 'border-success-400/40 bg-ink-900 text-success-400',
                                                state === 'current' && 'border-brand-400/60 bg-brand-600 text-white shadow-glow',
                                                state === 'upcoming' && 'border-white/10 bg-ink-900 text-ink-400',
                                            )}
                                        >
                                            {state === 'done' ? <Check className="size-4" /> : <s.icon className="size-4" />}
                                        </span>
                                        <span className="relative min-w-0">
                                            <span className={cn('block text-sm font-medium', state === 'upcoming' ? 'text-ink-400' : 'text-white')}>{s.title}</span>
                                            <span className="block truncate text-xs text-ink-400">{s.description}</span>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>

                    <div className="glass mt-8 hidden rounded-2xl p-5 text-sm lg:block">
                        <h2 className="font-medium text-white">What happens next</h2>
                        <ol className="mt-3 space-y-2.5 text-ink-300">
                            <li className="flex gap-2.5">
                                <UserCheck className="mt-0.5 size-4 shrink-0 text-aqua-300" /> A BankTech admin reviews your application.
                            </li>
                            <li className="flex gap-2.5">
                                <Mail className="mt-0.5 size-4 shrink-0 text-aqua-300" /> When it is approved, you get an email.
                            </li>
                            <li className="flex gap-2.5">
                                <Fingerprint className="mt-0.5 size-4 shrink-0 text-aqua-300" /> Sign in, set your PIN and your EUR account is ready.
                            </li>
                        </ol>
                    </div>
                </motion.aside>

                {/* Step panel */}
                <motion.div
                    id="register-panel"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1, ease: EASE_OUT }}
                    className="glass relative min-w-0 scroll-mt-28 overflow-hidden rounded-3xl"
                >
                    <div className="h-1 bg-white/5">
                        <motion.div className="h-full bg-brand-gradient" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={{ duration: 0.6, ease: EASE_OUT }} />
                    </div>

                    <form
                        noValidate
                        onSubmit={(e) => {
                            e.preventDefault();
                            void (isLast ? submit() : next());
                        }}
                        className="p-6 sm:p-10"
                    >
                        <div className="mb-8 flex items-start justify-between gap-4">
                            <div>
                                <div className="text-xs font-semibold tracking-[0.18em] text-aqua-400 uppercase">
                                    Step {step + 1} of {STEPS.length}
                                </div>
                                <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">{current.title}</h2>
                            </div>
                            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/[0.05] text-brand-200 ring-1 ring-white/10">
                                <current.icon className="size-5" />
                            </span>
                        </div>

                        {countries.isError && (step === 1 || step === 2) && (
                            <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-danger-400/30 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">
                                <span className="flex items-center gap-2">
                                    <CircleAlert className="size-4" /> We could not load the list of countries.
                                </span>
                                <Button variant="ghost" size="sm" onClick={() => void countries.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <AnimatePresence mode="wait" custom={direction} initial={false}>
                            <motion.div
                                key={step}
                                custom={direction}
                                variants={{
                                    enter: (d: number) => ({ opacity: 0, x: d * 36 }),
                                    center: { opacity: 1, x: 0 },
                                    exit: (d: number) => ({ opacity: 0, x: d * -36 }),
                                }}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                transition={{ duration: 0.32, ease: EASE_OUT }}
                            >
                                {step === 0 && <TypeStep form={form} />}
                                {step === 1 && <PersonalStep form={form} countries={countryList} loading={countries.isLoading} />}
                                {step === 2 && <AddressStep form={form} countries={countryList} loading={countries.isLoading} />}
                                {step === 3 && <IdentityStep form={form} />}
                                {step === 4 && <SecurityStep form={form} />}
                                {step === 5 && <ReviewStep form={form} countries={countryList} onEdit={go} />}
                            </motion.div>
                        </AnimatePresence>

                        <div className="mt-10 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-white/5 pt-6 sm:flex-row sm:items-center">
                            {step === 0 ? (
                                <p className="text-sm text-ink-400">
                                    Already approved?{' '}
                                    <Link to="/login" className="font-medium text-white hover:underline">
                                        Sign in
                                    </Link>
                                </p>
                            ) : (
                                <Button variant="ghost" onClick={() => go(step - 1)} icon={<ArrowLeft className="size-4" />} disabled={upload !== null}>
                                    Back
                                </Button>
                            )}
                            <Button type="submit" size="lg" loading={upload !== null} className="group">
                                {isLast ? (upload !== null ? (upload < 100 ? `Uploading ${upload}%` : 'Sending…') : 'Send application') : 'Continue'}
                                {upload === null && <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />}
                            </Button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </section>
    );
}

/* ================================================================== steps */

type StepProps = { form: UseFormReturn<Values> };

function TypeStep({ form }: StepProps) {
    const {
        register,
        watch,
        setValue,
        formState: { errors },
    } = form;
    const type = watch('type');
    const options = [
        { value: 'personal', icon: User, title: 'Personal', body: 'A EUR current account in your own name, for everyday banking.' },
        { value: 'business', icon: Building2, title: 'Business', body: 'For a company or sole trader, with you as the person behind the account.' },
    ] as const;

    return (
        <div className="space-y-6">
            <div role="radiogroup" aria-label="Account type" className="grid gap-4 sm:grid-cols-2">
                {options.map((option) => {
                    const active = type === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setValue('type', option.value, { shouldDirty: true })}
                            className={cn(
                                'relative rounded-2xl border p-5 text-left transition-colors',
                                active ? 'border-brand-400/60 bg-brand-500/10' : 'border-white/10 bg-white/[0.02] hover:border-white/20',
                            )}
                        >
                            <span className="flex items-start justify-between">
                                <span className={cn('grid size-11 place-items-center rounded-xl', active ? 'bg-brand-gradient text-white shadow-glow' : 'bg-white/[0.06] text-ink-200')}>
                                    <option.icon className="size-5" />
                                </span>
                                <span className={cn('grid size-5 place-items-center rounded-full border', active ? 'border-brand-400 bg-brand-500' : 'border-white/20')}>
                                    {active && <Check className="size-3 text-white" />}
                                </span>
                            </span>
                            <span className="mt-4 block font-display text-lg font-semibold text-white">{option.title}</span>
                            <span className="mt-1 block text-sm text-ink-300">{option.body}</span>
                        </button>
                    );
                })}
            </div>

            <AnimatePresence initial={false}>
                {type === 'business' && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: EASE_OUT }}
                        className="-mx-1 overflow-hidden px-1"
                    >
                        <div className="grid gap-5 py-1 sm:grid-cols-2">
                            <Input
                                label="Registered business name"
                                required
                                autoComplete="organization"
                                wrapperClassName="sm:col-span-2"
                                error={errors.business_name?.message}
                                {...register('business_name')}
                            />
                            <Input label="Registration number" required placeholder="e.g. HRB 123456" error={errors.registration_number?.message} {...register('registration_number')} />
                            <Input label="VAT number" placeholder="e.g. DE123456789" hint="Optional" error={errors.vat_number?.message} {...register('vat_number')} />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function countryOptions(countries: Country[], sepaOnly: boolean): Option[] {
    return countries
        .filter((c) => !sepaOnly || c.sepa)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({ value: c.code, label: c.name }));
}

function PersonalStep({ form, countries, loading }: StepProps & { countries: Country[]; loading: boolean }) {
    const {
        register,
        formState: { errors },
    } = form;
    const nationalities = useMemo(() => countryOptions(countries, false), [countries]);

    return (
        <div className="grid gap-5 sm:grid-cols-2">
            <Input label="First name" required autoComplete="given-name" error={errors.first_name?.message} {...register('first_name')} />
            <Input label="Last name" required autoComplete="family-name" error={errors.last_name?.message} {...register('last_name')} />
            <Input
                label="Email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                wrapperClassName="sm:col-span-2"
                hint="The approval email goes here, and it becomes your sign-in."
                error={errors.email?.message}
                {...register('email')}
            />
            <Input
                label="Mobile phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="+49 151 23456789"
                hint="International format, starting with +"
                error={errors.phone?.message}
                {...register('phone')}
            />
            <Input label="Date of birth" type="date" required autoComplete="bday" max={adultCutoff()} min="1900-01-01" error={errors.date_of_birth?.message} {...register('date_of_birth')} />
            <Select
                label="Nationality"
                required
                wrapperClassName="sm:col-span-2"
                placeholder={loading ? 'Loading countries…' : 'Choose a country'}
                options={nationalities}
                error={errors.nationality?.message}
                {...register('nationality')}
            />
        </div>
    );
}

function AddressStep({ form, countries, loading }: StepProps & { countries: Country[]; loading: boolean }) {
    const {
        register,
        formState: { errors },
    } = form;
    const residences = useMemo(() => countryOptions(countries, true), [countries]);

    return (
        <div className="grid gap-5 sm:grid-cols-2">
            <Input
                label="Street and house number"
                required
                autoComplete="street-address"
                wrapperClassName="sm:col-span-2"
                placeholder="Friedrichstraße 123"
                error={errors.street?.message}
                {...register('street')}
            />
            <Input label="Postal code" required autoComplete="postal-code" placeholder="10117" error={errors.postal_code?.message} {...register('postal_code')} />
            <Input label="City" required autoComplete="address-level2" placeholder="Berlin" error={errors.city?.message} {...register('city')} />
            <Select
                label="Country of residence"
                required
                wrapperClassName="sm:col-span-2"
                placeholder={loading ? 'Loading countries…' : 'Choose a country'}
                options={residences}
                hint="We open accounts for residents of SEPA countries."
                error={errors.country?.message}
                {...register('country')}
            />
        </div>
    );
}

function IdentityStep({ form }: StepProps) {
    const {
        register,
        control,
        watch,
        setValue,
        trigger,
        formState: { errors },
    } = form;
    const docType = watch('id_document_type');

    return (
        <div className="space-y-6">
            <div>
                <div className="mb-1.5 text-[13px] font-medium text-ink-200">
                    Document type<span className="ml-0.5 text-danger-400">*</span>
                </div>
                <div role="radiogroup" aria-label="Document type" className="grid gap-3 sm:grid-cols-3">
                    {ID_TYPES.map((t) => {
                        const active = docType === t.value;
                        return (
                            <button
                                key={t.value}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => {
                                    setValue('id_document_type', t.value, { shouldDirty: true });
                                    void trigger('id_document_type');
                                }}
                                className={cn(
                                    'flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors',
                                    active ? 'border-brand-400/60 bg-brand-500/10 text-white' : 'border-white/10 bg-white/[0.02] text-ink-200 hover:border-white/20',
                                )}
                            >
                                <t.icon className={cn('size-4.5', active ? 'text-brand-200' : 'text-ink-400')} />
                                {t.label}
                            </button>
                        );
                    })}
                </div>
                {errors.id_document_type?.message && <p className="mt-1.5 text-xs text-danger-400">{errors.id_document_type.message}</p>}
            </div>

            <Input label="Document number" required autoComplete="off" placeholder="As printed on the document" error={errors.id_document_number?.message} {...register('id_document_number')} />

            <Controller
                name="id_document"
                control={control}
                render={({ field, fieldState }) => (
                    <Dropzone
                        value={field.value}
                        onChange={(file) => {
                            field.onChange(file);
                            void trigger('id_document');
                        }}
                        onBlur={field.onBlur}
                        focusRef={field.ref}
                        error={fieldState.error?.message}
                    />
                )}
            />

            <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-400">
                <Lock className="mt-0.5 size-3.5 shrink-0" />
                Your document is stored privately and only shown to the admins reviewing your application. If the application is declined, it is deleted.
            </p>
        </div>
    );
}

function Dropzone({ value, onChange, onBlur, focusRef, error }: { value: File | null; onChange: (file: File | null) => void; onBlur: () => void; focusRef: RefCallBack; error?: string }) {
    const fileInput = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!value || !value.type.startsWith('image/')) {
            setPreview(null);
            return;
        }
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    const pick = (files: FileList | null) => {
        const file = files?.[0];
        if (file) onChange(file);
    };
    const open = () => fileInput.current?.click();

    return (
        <div className="space-y-1.5">
            <div className="text-[13px] font-medium text-ink-200">
                ID document<span className="ml-0.5 text-danger-400">*</span>
            </div>

            {value ? (
                <div className={cn('flex items-center gap-4 rounded-2xl border bg-white/[0.03] p-3', error ? 'border-danger-400/60' : 'border-white/10')}>
                    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/5">
                        {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <FileText className="size-6 text-brand-300" />}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-white">{value.name}</div>
                        <div className="text-xs text-ink-400">{formatBytes(value.size)}</div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={open} ref={focusRef}>
                        Replace
                    </Button>
                    <button type="button" aria-label="Remove file" onClick={() => onChange(null)} className="rounded-lg p-2 text-ink-400 hover:bg-white/5 hover:text-danger-400">
                        <Trash2 className="size-4" />
                    </button>
                </div>
            ) : (
                <div
                    ref={focusRef}
                    role="button"
                    tabIndex={0}
                    aria-label="Upload ID document"
                    onClick={open}
                    onBlur={onBlur}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            open();
                        }
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        pick(e.dataTransfer.files);
                    }}
                    className={cn(
                        'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center transition-colors outline-none focus-visible:border-brand-400',
                        dragging ? 'border-brand-400 bg-brand-500/10' : error ? 'border-danger-400/60 bg-danger-500/5' : 'border-white/15 bg-white/[0.02] hover:border-white/30',
                    )}
                >
                    <motion.span animate={dragging ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }} className="grid size-12 place-items-center rounded-2xl bg-white/[0.06] text-brand-300">
                        <Upload className="size-5" />
                    </motion.span>
                    <div className="text-sm text-white">
                        <span className="font-medium text-brand-200">Choose a file</span> or drag it here
                    </div>
                    <div className="text-xs text-ink-400">JPG, PNG or PDF · up to 5 MB</div>
                </div>
            )}

            <input
                ref={fileInput}
                type="file"
                tabIndex={-1}
                aria-hidden
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                className="sr-only"
                onChange={(e) => {
                    pick(e.target.files);
                    e.target.value = '';
                }}
            />
            {error && <p className="text-xs text-danger-400">{error}</p>}
        </div>
    );
}

function SecurityStep({ form }: StepProps) {
    const {
        register,
        watch,
        formState: { errors },
    } = form;
    const [show, setShow] = useState(false);
    const password = watch('password');
    const passed = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
    const strengthColor = ['bg-danger-500', 'bg-danger-400', 'bg-warning-400', 'bg-aqua-400', 'bg-success-400'][passed];

    const toggle = (
        <button type="button" onClick={() => setShow((v) => !v)} className="rounded-md p-1 text-ink-400 hover:text-white" aria-label={show ? 'Hide passwords' : 'Show passwords'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
    );

    return (
        <div className="space-y-5">
            <Input
                label="Password"
                type={show ? 'text' : 'password'}
                required
                autoComplete="new-password"
                leading={<Lock className="size-4" />}
                trailing={toggle}
                error={errors.password?.message}
                {...register('password')}
            />

            <div>
                <div className="flex gap-1.5">
                    {PASSWORD_RULES.map((rule, i) => (
                        <span key={rule.label} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                            <motion.span className={cn('block h-full', strengthColor)} initial={false} animate={{ width: i < passed ? '100%' : '0%' }} transition={{ duration: 0.3 }} />
                        </span>
                    ))}
                </div>
                <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    {PASSWORD_RULES.map((rule) => {
                        const ok = rule.test(password);
                        return (
                            <li key={rule.label} className={cn('flex items-center gap-2 transition-colors', ok ? 'text-success-400' : 'text-ink-400')}>
                                <motion.span
                                    animate={{ scale: ok ? [1, 1.3, 1] : 1 }}
                                    transition={{ duration: 0.3 }}
                                    className={cn('grid size-4 place-items-center rounded-full border', ok ? 'border-success-400 bg-success-500/20' : 'border-white/15')}
                                >
                                    {ok && <Check className="size-2.5" />}
                                </motion.span>
                                {rule.label}
                            </li>
                        );
                    })}
                </ul>
            </div>

            <Input
                label="Repeat password"
                type={show ? 'text' : 'password'}
                required
                autoComplete="new-password"
                leading={<Lock className="size-4" />}
                error={errors.password_confirmation?.message}
                {...register('password_confirmation')}
            />

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-ink-300">
                <Fingerprint className="mt-0.5 size-5 shrink-0 text-aqua-300" />
                <p>
                    After your first sign-in you will also choose a <span className="text-white">6-digit PIN</span>. Your password signs you in; the PIN confirms payments and
                    other sensitive actions.
                </p>
            </div>
        </div>
    );
}

function SummaryGroup({ title, onEdit, rows }: { title: string; onEdit: () => void; rows: [string, ReactNode][] }) {
    return (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02]">
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-2.5">
                <h3 className="text-xs font-semibold tracking-[0.16em] text-ink-400 uppercase">{title}</h3>
                <button type="button" onClick={onEdit} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-ink-300 hover:bg-white/5 hover:text-white">
                    <Pencil className="size-3" /> Edit
                </button>
            </div>
            <dl className="divide-y divide-white/5 text-sm">
                {rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
                        <dt className="shrink-0 text-ink-400">{label}</dt>
                        <dd className="min-w-0 truncate text-right text-white">{value || '—'}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

function ReviewStep({ form, countries, onEdit }: StepProps & { countries: Country[]; onEdit: (step: number) => void }) {
    const {
        register,
        watch,
        formState: { errors },
    } = form;
    const v = watch();
    const countryName = (code: string) => countries.find((c) => c.code === code)?.name ?? code;
    const docLabel = ID_TYPES.find((t) => t.value === v.id_document_type)?.label ?? '';

    const accountRows: [string, ReactNode][] = [['Type', v.type === 'business' ? 'Business' : 'Personal']];
    if (v.type === 'business') {
        accountRows.push(['Business name', v.business_name], ['Registration no.', v.registration_number], ['VAT number', normalizeVat(v.vat_number)]);
    }

    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
                <SummaryGroup title="Account" onEdit={() => onEdit(0)} rows={accountRows} />
                <SummaryGroup
                    title="About you"
                    onEdit={() => onEdit(1)}
                    rows={[
                        ['Name', `${v.first_name} ${v.last_name}`.trim()],
                        ['Email', v.email],
                        ['Phone', normalizePhone(v.phone)],
                        ['Born', v.date_of_birth],
                        ['Nationality', countryName(v.nationality)],
                    ]}
                />
                <SummaryGroup
                    title="Address"
                    onEdit={() => onEdit(2)}
                    rows={[
                        ['Street', v.street],
                        ['City', `${v.postal_code} ${v.city}`.trim()],
                        ['Country', countryName(v.country)],
                    ]}
                />
                <SummaryGroup
                    title="Identity"
                    onEdit={() => onEdit(3)}
                    rows={[
                        ['Document', docLabel],
                        ['Number', v.id_document_number],
                        ['File', v.id_document?.name ?? ''],
                    ]}
                />
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <Checkbox
                    label={
                        <>
                            I confirm these details are correct, and I understand that BankTech is a portfolio project, not a licensed bank, so no real money moves.
                        </>
                    }
                    error={errors.terms?.message}
                    {...register('terms')}
                />
            </div>
        </div>
    );
}

/* ================================================================== success */

function SubmittedView({ result }: { result: Submitted }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(result.reference);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            toast.error('Could not copy. Please note the reference down.');
        }
    };

    return (
        <section className="noise relative isolate overflow-hidden px-6 pt-32 pb-24 sm:pt-40">
            <Aurora className="-z-10 opacity-60" />
            <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.8, ease: EASE_OUT }}
                className="glass mx-auto max-w-2xl rounded-3xl p-8 text-center sm:p-12"
            >
                <svg viewBox="0 0 52 52" className="mx-auto size-24" aria-hidden>
                    <motion.circle cx="26" cy="26" r="24" fill="none" stroke="#9a72f8" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: EASE_OUT }} />
                    <motion.path
                        d="M15 27 l7 7 l15 -16"
                        fill="none"
                        stroke="#a3e635"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.6, duration: 0.5, ease: EASE_OUT }}
                    />
                </svg>

                <h1 className="mt-8 font-display text-3xl font-semibold text-white sm:text-4xl">Application received</h1>
                <p className="mx-auto mt-3 max-w-md text-ink-300">{result.message}</p>

                <div className="mx-auto mt-8 flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ink-950/60 px-5 py-4 text-left">
                    <div>
                        <div className="text-[10px] font-semibold tracking-[0.2em] text-ink-400 uppercase">Your reference</div>
                        <div className="mt-1 font-mono text-lg text-white">{result.reference}</div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => void copy()} icon={copied ? <Check className="size-4 text-success-400" /> : <Copy className="size-4" />}>
                        {copied ? 'Copied' : 'Copy'}
                    </Button>
                </div>

                <ol className="mx-auto mt-10 max-w-md space-y-4 text-left">
                    {[
                        { icon: UserCheck, text: 'A BankTech admin reviews your application and ID document.' },
                        { icon: Mail, text: 'You get an email as soon as it is approved.' },
                        { icon: Fingerprint, text: 'Sign in, set your 6-digit PIN, and your EUR account is ready to use.' },
                    ].map((item, i) => (
                        <motion.li
                            key={item.text}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.9 + i * 0.12, duration: 0.5, ease: EASE_OUT }}
                            className="flex items-start gap-3 text-sm text-ink-300"
                        >
                            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-aqua-300">
                                <item.icon className="size-4" />
                            </span>
                            <span className="pt-1.5">{item.text}</span>
                        </motion.li>
                    ))}
                </ol>

                <div className="mt-10 flex flex-wrap justify-center gap-3">
                    <ButtonLink to="/">Back to home</ButtonLink>
                    <ButtonLink to="/about" variant="secondary">
                        How BankTech works
                    </ButtonLink>
                </div>
            </motion.div>
        </section>
    );
}
