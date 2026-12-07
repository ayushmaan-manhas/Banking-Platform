import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({ className }: { className?: string }) {
    return <Loader2 className={cn('size-5 animate-spin text-brand-300', className)} aria-label="Loading" />;
}

export function PageLoader() {
    return (
        <div className="grid min-h-[50vh] place-items-center">
            <div className="flex flex-col items-center gap-4">
                <div className="relative size-12">
                    <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-400 border-r-aqua-400" />
                    <div className="absolute inset-2 rounded-full bg-brand-500/20 blur-md" />
                </div>
                <span className="text-xs tracking-[0.2em] text-ink-400 uppercase">Loading</span>
            </div>
        </div>
    );
}
