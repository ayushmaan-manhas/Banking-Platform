import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

/** Six separate boxes for a numeric PIN; paste of the whole PIN works. */
export function PinInput({ value, onChange, length = 6, autoFocus = false, error = false, masked = true }: {
    value: string;
    onChange: (v: string) => void;
    length?: number;
    autoFocus?: boolean;
    error?: boolean;
    masked?: boolean;
}) {
    const refs = useRef<Array<HTMLInputElement | null>>([]);
    const digits = Array.from({ length }, (_, i) => value[i] ?? '');

    const setAt = (i: number, d: string) => {
        const next = (value.slice(0, i) + d + value.slice(i + 1)).slice(0, length);
        onChange(next.replace(/\D/g, ''));
    };

    const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace') {
            e.preventDefault();
            if (digits[i]) setAt(i, '');
            else if (i > 0) {
                refs.current[i - 1]?.focus();
                onChange(value.slice(0, i - 1));
            }
        } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
        else if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
    };

    const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
        if (pasted) {
            e.preventDefault();
            onChange(pasted);
            refs.current[Math.min(pasted.length, length - 1)]?.focus();
        }
    };

    return (
        <div className="flex justify-center gap-2 sm:gap-3">
            {digits.map((d, i) => (
                <input
                    key={i}
                    ref={(el) => {
                        refs.current[i] = el;
                    }}
                    value={d}
                    autoFocus={autoFocus && i === 0}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    type={masked ? 'password' : 'text'}
                    maxLength={1}
                    aria-label={`PIN digit ${i + 1}`}
                    onPaste={onPaste}
                    onKeyDown={(e) => onKey(i, e)}
                    onChange={(e) => {
                        const ch = e.target.value.replace(/\D/g, '').slice(-1);
                        if (!ch) return;
                        setAt(i, ch);
                        refs.current[i + 1]?.focus();
                    }}
                    className={cn(
                        'size-12 rounded-xl border bg-white/[0.04] text-center font-display text-xl font-semibold text-white outline-none transition sm:size-14',
                        'focus:border-brand-400 focus:ring-4 focus:ring-brand-500/20',
                        error ? 'border-danger-400/70' : d ? 'border-brand-400/50' : 'border-white/10',
                    )}
                />
            ))}
        </div>
    );
}
