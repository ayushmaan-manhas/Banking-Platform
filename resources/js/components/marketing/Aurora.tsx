import { cn } from '@/lib/utils';

/**
 * Slow-drifting colour fields behind a section. Pure CSS radial gradients animated with
 * transforms only, so it costs no JavaScript per frame and no blur filter.
 */
export function Aurora({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
            <div className="absolute -top-[35%] left-[5%] h-[80vmax] w-[80vmax] animate-aurora rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.34),transparent_60%)]" />
            <div className="absolute -top-[25%] -right-[30%] h-[70vmax] w-[70vmax] animate-aurora rounded-full bg-[radial-gradient(circle,rgb(34_211_238/0.2),transparent_60%)] [animation-delay:-6s] [animation-duration:22s]" />
            <div className="absolute -bottom-[45%] -left-[25%] h-[65vmax] w-[65vmax] animate-aurora rounded-full bg-[radial-gradient(circle,rgb(116_64_232/0.24),transparent_60%)] [animation-delay:-12s] [animation-duration:27s]" />
        </div>
    );
}
