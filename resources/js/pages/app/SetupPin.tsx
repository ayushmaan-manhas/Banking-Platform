import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Check, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react';
import { api, errorMessage, fieldErrors, type ApiUser } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { PinInput } from '@/components/ui/PinInput';
import { cn } from '@/lib/utils';

/** Client-side mirror of the server's StrongPin rule (the server stays the authority). */
function weakReason(pin: string): string | null {
    if (pin.length !== 6) return null;
    if (new Set(pin).size === 1) return 'All six digits are the same.';
    if ('0123456789'.includes(pin) || '9876543210'.includes(pin)) return 'Sequential digits are too easy to guess.';
    return null;
}

type Step = 'choose' | 'confirm' | 'password';

/** First sign-in: every money action is confirmed with this PIN, so it is set before anything else. */
export default function SetupPin() {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [step, setStep] = useState<Step>('choose');
    const [pin, setPin] = useState('');
    const [confirm, setConfirm] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    if (user?.has_pin) return <Navigate to="/app" replace />;

    const next = () => {
        setError(null);
        if (step === 'choose') {
            const weak = weakReason(pin);
            if (pin.length !== 6) return setError('Enter 6 digits.');
            if (weak) return setError(weak);
            setStep('confirm');
        } else if (step === 'confirm') {
            if (confirm !== pin) {
                setConfirm('');
                return setError('The PINs do not match. Try again.');
            }
            setStep('password');
        }
    };

    const submit = async () => {
        setBusy(true);
        setError(null);
        try {
            const res = await api.post<{ message: string; data: ApiUser }>('/profile/pin', { pin, pin_confirmation: confirm, password });
            updateUser(res.data.data);
            toast.success('Your PIN is set. Welcome to BankTech!');
            navigate('/app', { replace: true });
        } catch (e) {
            const fields = fieldErrors(e);
            if (fields.pin) {
                setStep('choose');
                setPin('');
                setConfirm('');
            }
            setError(fields.pin ?? fields.password ?? errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    const steps: { key: Step; label: string }[] = [
        { key: 'choose', label: 'Choose' },
        { key: 'confirm', label: 'Confirm' },
        { key: 'password', label: 'Verify' },
    ];
    const index = steps.findIndex((s) => s.key === step);

    return (
        <div className="mx-auto max-w-lg py-6">
            <Card className="relative overflow-hidden p-6 sm:p-10">
                <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.3),transparent_65%)]" />
                <div className="relative text-center">
                    <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', damping: 14 }}
                        className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow"
                    >
                        <Fingerprint className="size-8" />
                    </motion.div>
                    <h1 className="mt-5 font-display text-2xl font-semibold text-white">Create your transaction PIN</h1>
                    <p className="mx-auto mt-2 max-w-sm text-sm text-ink-300">
                        You will enter it to send money, add payees and reveal card details. Each confirmation works once and expires after 5 minutes.
                    </p>

                    <ol className="mt-6 flex items-center justify-center gap-2">
                        {steps.map((s, i) => (
                            <li key={s.key} className="flex items-center gap-2">
                                <span
                                    className={cn(
                                        'grid size-7 place-items-center rounded-full text-xs font-semibold transition',
                                        i < index ? 'bg-success-500 text-ink-950' : i === index ? 'bg-brand-gradient text-white' : 'bg-white/5 text-ink-400',
                                    )}
                                >
                                    {i < index ? <Check className="size-3.5" /> : i + 1}
                                </span>
                                <span className={cn('text-xs', i === index ? 'text-white' : 'text-ink-400')}>{s.label}</span>
                                {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-white/10" />}
                            </li>
                        ))}
                    </ol>

                    <div className="mt-8 min-h-36">
                        <AnimatePresence mode="wait">
                            <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
                                {step === 'choose' && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            next();
                                        }}
                                    >
                                        <p className="mb-4 text-sm text-ink-200">Choose 6 digits</p>
                                        <PinInput value={pin} onChange={setPin} autoFocus error={!!error} />
                                        <Button type="submit" className="mt-6 w-full" disabled={pin.length !== 6}>
                                            Continue
                                        </Button>
                                    </form>
                                )}
                                {step === 'confirm' && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            next();
                                        }}
                                    >
                                        <p className="mb-4 text-sm text-ink-200">Enter the same 6 digits again</p>
                                        <PinInput value={confirm} onChange={setConfirm} autoFocus error={!!error} />
                                        <div className="mt-6 flex gap-2">
                                            <Button
                                                variant="ghost"
                                                onClick={() => {
                                                    setStep('choose');
                                                    setConfirm('');
                                                    setError(null);
                                                }}
                                            >
                                                Back
                                            </Button>
                                            <Button type="submit" className="flex-1" disabled={confirm.length !== 6}>
                                                Continue
                                            </Button>
                                        </div>
                                    </form>
                                )}
                                {step === 'password' && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            void submit();
                                        }}
                                        className="text-left"
                                    >
                                        <Input
                                            label="Confirm with your password"
                                            type="password"
                                            autoComplete="current-password"
                                            autoFocus
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            leading={<KeyRound className="size-4" />}
                                            hint="Proves it is really you setting the PIN."
                                        />
                                        <Button type="submit" className="mt-6 w-full" loading={busy} disabled={!password} icon={<ShieldCheck className="size-4" />}>
                                            Create PIN
                                        </Button>
                                    </form>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    <p className="min-h-5 text-sm text-danger-400" role="alert">
                        {error}
                    </p>
                </div>
            </Card>
            <p className="mt-4 text-center text-xs text-ink-400">Avoid repeated or sequential digits and your birth date. BankTech staff will never ask for your PIN.</p>
        </div>
    );
}
