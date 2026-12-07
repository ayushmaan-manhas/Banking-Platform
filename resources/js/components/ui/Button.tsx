import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline';
type Size = 'sm' | 'md' | 'lg';

const base =
    'relative inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-all duration-200 select-none disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]';

const variants: Record<Variant, string> = {
    primary:
        'bg-brand-gradient text-white shadow-glow hover:brightness-110 hover:shadow-[0_0_0_1px_rgb(139_92_246/0.4),0_14px_50px_-10px_rgb(34_211_238/0.5)]',
    secondary: 'glass text-white hover:bg-white/10',
    outline: 'border border-white/15 text-white hover:border-white/30 hover:bg-white/5',
    ghost: 'text-ink-200 hover:text-white hover:bg-white/5',
    danger: 'bg-danger-500/90 text-white hover:bg-danger-500 shadow-[0_10px_30px_-12px_rgb(244_63_94/0.7)]',
    success: 'bg-success-500 text-ink-950 hover:bg-success-400 shadow-[0_10px_30px_-12px_rgb(132_204_22/0.7)]',
};

const sizes: Record<Size, string> = {
    sm: 'h-9 px-3.5 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-13 px-7 text-base',
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    icon?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = 'primary', size = 'md', loading = false, icon, className, children, disabled, type = 'button', ...props },
    ref,
) {
    return (
        <button ref={ref} type={type} className={cn(base, variants[variant], sizes[size], className)} disabled={disabled || loading} {...props}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
            {children}
        </button>
    );
});

export function ButtonLink({
    variant = 'primary',
    size = 'md',
    icon,
    className,
    children,
    ...props
}: LinkProps & { variant?: Variant; size?: Size; icon?: ReactNode }) {
    return (
        <Link className={cn(base, variants[variant], sizes[size], className)} {...props}>
            {icon}
            {children}
        </Link>
    );
}
