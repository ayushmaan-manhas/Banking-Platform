import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const control =
    'w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white placeholder:text-ink-400 transition-colors outline-none focus:border-brand-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-brand-500/15 disabled:opacity-60 aria-[invalid=true]:border-danger-400/70 aria-[invalid=true]:ring-danger-500/10';

type FieldShellProps = {
    label?: ReactNode;
    hint?: ReactNode;
    error?: string;
    required?: boolean;
    className?: string;
    id: string;
    children: ReactNode;
};

function FieldShell({ label, hint, error, required, className, id, children }: FieldShellProps) {
    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <label htmlFor={id} className="block text-[13px] font-medium text-ink-200">
                    {label}
                    {required && <span className="ml-0.5 text-danger-400">*</span>}
                </label>
            )}
            {children}
            {error ? (
                <p id={`${id}-error`} className="text-xs text-danger-400">
                    {error}
                </p>
            ) : hint ? (
                <p className="text-xs text-ink-400">{hint}</p>
            ) : null}
        </div>
    );
}

type Common = { label?: ReactNode; hint?: ReactNode; error?: string; wrapperClassName?: string; leading?: ReactNode; trailing?: ReactNode };

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Common>(function Input(
    { label, hint, error, wrapperClassName, className, id, required, leading, trailing, ...props },
    ref,
) {
    const autoId = useId();
    const fieldId = id ?? autoId;
    return (
        <FieldShell label={label} hint={hint} error={error} required={required} className={wrapperClassName} id={fieldId}>
            <div className="relative">
                {leading && <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-400">{leading}</div>}
                <input
                    ref={ref}
                    id={fieldId}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${fieldId}-error` : undefined}
                    className={cn(control, 'h-11', leading && 'pl-10', trailing && 'pr-12', className)}
                    {...props}
                />
                {trailing && <div className="absolute inset-y-0 right-3 flex items-center text-ink-300">{trailing}</div>}
            </div>
        </FieldShell>
    );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Common>(function Textarea(
    { label, hint, error, wrapperClassName, className, id, required, ...props },
    ref,
) {
    const autoId = useId();
    const fieldId = id ?? autoId;
    return (
        <FieldShell label={label} hint={hint} error={error} required={required} className={wrapperClassName} id={fieldId}>
            <textarea
                ref={ref}
                id={fieldId}
                required={required}
                aria-invalid={error ? true : undefined}
                className={cn(control, 'min-h-28 py-3', className)}
                {...props}
            />
        </FieldShell>
    );
});

export type Option = { value: string; label: string };

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Common & { options: Option[]; placeholder?: string }>(
    function Select({ label, hint, error, wrapperClassName, className, id, required, options, placeholder, ...props }, ref) {
        const autoId = useId();
        const fieldId = id ?? autoId;
        return (
            <FieldShell label={label} hint={hint} error={error} required={required} className={wrapperClassName} id={fieldId}>
                <select
                    ref={ref}
                    id={fieldId}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    className={cn(control, 'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27 fill=%27%239aa3c7%27%3E%3Cpath d=%27M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z%27/%3E%3C/svg%3E")] bg-[length:18px] bg-[right_12px_center] bg-no-repeat pr-10 [&>option]:bg-ink-900', className)}
                    {...props}
                >
                    {placeholder !== undefined && <option value="">{placeholder}</option>}
                    {options.map((o) => (
                        <option key={o.value} value={o.value}>
                            {o.label}
                        </option>
                    ))}
                </select>
            </FieldShell>
        );
    },
);

export const Checkbox = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; error?: string }>(function Checkbox(
    { label, error, className, id, ...props },
    ref,
) {
    const autoId = useId();
    const fieldId = id ?? autoId;
    return (
        <div className={className}>
            <label htmlFor={fieldId} className="flex cursor-pointer items-start gap-3 text-sm text-ink-200">
                <input
                    ref={ref}
                    id={fieldId}
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 cursor-pointer appearance-none rounded-[5px] border border-white/20 bg-white/5 transition checked:border-brand-400 checked:bg-brand-500 checked:bg-[url('data:image/svg+xml,%3Csvg viewBox=%270 0 16 16%27 fill=%27white%27 xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cpath d=%27M12.2 5.3a.8.8 0 0 1 0 1.1l-5 5a.8.8 0 0 1-1.1 0l-2.3-2.3a.8.8 0 1 1 1.1-1.1l1.7 1.7 4.5-4.4a.8.8 0 0 1 1.1 0z%27/%3E%3C/svg%3E')]"
                    {...props}
                />
                <span>{label}</span>
            </label>
            {error && <p className="mt-1 text-xs text-danger-400">{error}</p>}
        </div>
    );
});

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; disabled?: boolean }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className="group inline-flex items-center gap-3 text-sm text-ink-200 disabled:opacity-50"
        >
            <span className={cn('relative h-6 w-11 rounded-full transition-colors', checked ? 'bg-brand-gradient' : 'bg-white/10')}>
                <span className={cn('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
            </span>
            {label}
        </button>
    );
}
