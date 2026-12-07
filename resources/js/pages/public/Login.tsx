import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CircleAlert, Eye, EyeOff, Fingerprint, KeyRound, Lock, Mail, RefreshCw } from 'lucide-react';
import { Aurora } from '@/components/marketing/Aurora';
import { HeroCard } from '@/components/marketing/BankCard';
import { EASE_OUT } from '@/components/marketing/motion';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { errorMessage, fieldErrors } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const schema = z.object({
    email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
    password: z.string().min(1, 'Enter your password'),
});

type LoginValues = z.infer<typeof schema>;

const PROTECTIONS = [
    { icon: KeyRound, text: 'A 15-minute RS256 access token, held in memory only' },
    { icon: RefreshCw, text: 'A refresh token that rotates on every use' },
    { icon: Fingerprint, text: 'Your PIN in front of every payment' },
];

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = (location.state as { from?: string } | null)?.from;
    const [formError, setFormError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting, submitCount },
    } = useForm<LoginValues>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { email: '', password: '' } });

    const onSubmit = async (values: LoginValues) => {
        setFormError(null);
        try {
            const user = await login(values.email, values.password);
            const home = user.role === 'admin' ? '/admin' : '/app';
            // Only return to the page they came from if it belongs to their own area.
            navigate(from && from.startsWith(home) ? from : home, { replace: true });
        } catch (error) {
            const status = isAxiosError(error) ? error.response?.status : undefined;
            if (status === 429) {
                setFormError('Too many attempts, try again in a minute.');
                return;
            }
            const fields = fieldErrors(error);
            if (status === 422 && (fields.email || fields.password) && Object.keys(fields).length === 1) {
                const [field, message] = Object.entries(fields)[0];
                if (field === 'password') setError('password', { message });
                else setFormError(message);
                return;
            }
            setFormError(errorMessage(error, 'Those details did not work. Check them and try again.'));
        }
    };

    return (
        <section className="noise relative isolate overflow-hidden px-6 pt-32 pb-20 sm:pt-36">
            <Aurora className="-z-10 opacity-60" />
            <div className="grid-lines absolute inset-0 -z-10" />

            <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-2">
                {/* Visual side (desktop) */}
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.9, ease: EASE_OUT }}
                    className="hidden lg:block"
                >
                    <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight text-white">
                        Welcome <span className="text-gradient">back.</span>
                    </h1>
                    <p className="mt-4 max-w-md text-lg text-ink-300">Sign in to see your balance, send money and manage your cards.</p>
                    <div className="mt-12 max-w-sm">
                        <HeroCard chips={false} />
                    </div>
                    <ul className="mt-44 space-y-3">
                        {PROTECTIONS.map((item, i) => (
                            <motion.li
                                key={item.text}
                                initial={{ opacity: 0, x: -12 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 + i * 0.1, duration: 0.6, ease: EASE_OUT }}
                                className="flex items-center gap-3 text-sm text-ink-300"
                            >
                                <item.icon className="size-4 text-aqua-300" />
                                {item.text}
                            </motion.li>
                        ))}
                    </ul>
                </motion.div>

                {/* Form */}
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: EASE_OUT }} className="mx-auto w-full max-w-md">
                    <div className="glass relative overflow-hidden rounded-3xl p-7 sm:p-10">
                        <div className="pointer-events-none absolute -top-24 -right-24 size-56 rounded-full bg-brand-500/20 blur-3xl" />
                        <div className="relative">
                            <span className="grid size-12 place-items-center rounded-2xl bg-brand-gradient shadow-glow">
                                <Lock className="size-5.5 text-white" />
                            </span>
                            <h2 className="mt-6 font-display text-2xl font-semibold text-white">Sign in to BankTech</h2>
                            <p className="mt-1.5 text-sm text-ink-300">Use the email and password from your application.</p>

                            <AnimatePresence>
                                {formError && (
                                    <motion.div
                                        key={`${formError}-${submitCount}`}
                                        role="alert"
                                        initial={{ opacity: 0, height: 0, x: 0 }}
                                        animate={{ opacity: 1, height: 'auto', x: [0, -8, 8, -5, 5, 0] }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.45 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="mt-6 flex items-start gap-3 rounded-xl border border-danger-400/30 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">
                                            <CircleAlert className="mt-0.5 size-4 shrink-0" />
                                            <span>{formError}</span>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5">
                                <Input
                                    label="Email"
                                    type="email"
                                    autoComplete="username"
                                    autoFocus
                                    placeholder="you@example.com"
                                    leading={<Mail className="size-4" />}
                                    error={errors.email?.message}
                                    {...register('email')}
                                />
                                <Input
                                    label="Password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    placeholder="••••••••••"
                                    leading={<Lock className="size-4" />}
                                    error={errors.password?.message}
                                    trailing={
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((v) => !v)}
                                            className="rounded-md p-1 text-ink-400 hover:text-white"
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        >
                                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                        </button>
                                    }
                                    {...register('password')}
                                />
                                <div className="flex justify-end text-xs">
                                    <Link to="/contact" className="text-ink-400 hover:text-white">
                                        Forgot your password? Contact us
                                    </Link>
                                </div>
                                <Button type="submit" size="lg" loading={isSubmitting} className="group w-full">
                                    Sign in
                                    {!isSubmitting && <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />}
                                </Button>
                            </form>

                            <div className="mt-8 border-t border-white/5 pt-6 text-center text-sm text-ink-300">
                                No account yet?{' '}
                                <Link to="/register" className="font-medium text-white underline-offset-4 hover:underline">
                                    Apply for one
                                </Link>
                                <p className="mt-2 text-xs text-ink-400">Applications are reviewed by our team. You can sign in once you receive the approval email.</p>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
