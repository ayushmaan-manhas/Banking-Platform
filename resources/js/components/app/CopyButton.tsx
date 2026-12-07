import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function CopyButton({ value, label = 'Copied', className }: { value: string; label?: string; className?: string }) {
    const [done, setDone] = useState(false);

    return (
        <button
            type="button"
            aria-label="Copy to clipboard"
            onClick={async (e) => {
                e.stopPropagation();
                await navigator.clipboard.writeText(value.replace(/\s+/g, ''));
                setDone(true);
                toast.success(label);
                setTimeout(() => setDone(false), 1500);
            }}
            className={cn('inline-grid size-7 place-items-center rounded-lg text-ink-300 transition hover:bg-white/10 hover:text-white', className)}
        >
            {done ? <Check className="size-3.5 text-success-400" /> : <Copy className="size-3.5" />}
        </button>
    );
}
