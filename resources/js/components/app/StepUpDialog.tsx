import { useEffect, useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { Fingerprint, LockKeyhole } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { PinInput } from '@/components/ui/PinInput';
import { Spinner } from '@/components/ui/PageLoader';
import { errorCode, errorMessage, stepUp, type StepUpScope } from '@/lib/api';
import axios from 'axios';

/**
 * Asks for the 6-digit PIN, exchanges it for a single-use action token (POST /auth/step-up)
 * and hands the token to `onConfirmed`, which performs the protected request.
 * If that request fails, its error is shown here and the customer can try again.
 */
export function StepUpDialog({
    open,
    scope,
    title = 'Confirm with your PIN',
    description,
    onClose,
    onConfirmed,
}: {
    open: boolean;
    scope: StepUpScope;
    title?: string;
    description?: string;
    onClose: () => void;
    onConfirmed: (actionToken: string) => Promise<unknown> | unknown;
}) {
    const [pin, setPin] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [locked, setLocked] = useState(false);
    const shake = useAnimationControls();

    useEffect(() => {
        if (open) {
            setPin('');
            setError(null);
            setLocked(false);
        }
    }, [open]);

    useEffect(() => {
        if (pin.length !== 6 || busy || locked) return;

        let cancelled = false;
        (async () => {
            setBusy(true);
            setError(null);
            try {
                const token = await stepUp(pin, scope);
                if (cancelled) return;
                await onConfirmed(token);
            } catch (e) {
                if (cancelled) return;
                const code = errorCode(e);
                const attemptsLeft = axios.isAxiosError(e) ? (e.response?.data?.context?.attempts_left as number | undefined) : undefined;
                setLocked(code === 'PIN_LOCKED');
                setError(
                    code === 'PIN_INVALID' && attemptsLeft !== undefined
                        ? `Incorrect PIN. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left before a 15-minute lock.`
                        : errorMessage(e),
                );
                setPin('');
                void shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
            } finally {
                if (!cancelled) setBusy(false);
            }
        })();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pin]);

    return (
        <Modal open={open} onClose={busy ? () => {} : onClose} size="sm">
            <div className="py-2 text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-500/15 text-brand-200 ring-1 ring-brand-400/30">
                    {locked ? <LockKeyhole className="size-7" /> : <Fingerprint className="size-7" />}
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-white">{title}</h2>
                <p className="mx-auto mt-1.5 max-w-xs text-sm text-ink-300">
                    {description ?? 'Your PIN unlocks this one action. The confirmation expires in 5 minutes and works only once.'}
                </p>

                <motion.div animate={shake} className="mt-6">
                    <PinInput value={pin} onChange={setPin} autoFocus error={!!error} />
                </motion.div>

                <div className="mt-4 min-h-10 text-sm">
                    {busy ? (
                        <span className="inline-flex items-center gap-2 text-ink-300">
                            <Spinner className="size-4" /> Confirming…
                        </span>
                    ) : error ? (
                        <span className="text-danger-400">{error}</span>
                    ) : (
                        <span className="text-ink-400">Enter the 6 digits you chose after your first sign-in.</span>
                    )}
                </div>
            </div>
        </Modal>
    );
}
