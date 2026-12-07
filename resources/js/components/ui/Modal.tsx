import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title?: ReactNode;
    description?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    /** Slide in from the right instead of popping up in the centre. */
    drawer?: boolean;
};

const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

export function Modal({ open, onClose, title, description, children, footer, size = 'md', drawer = false }: ModalProps) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open, onClose]);

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className={cn('fixed inset-0 z-50 flex', drawer ? 'justify-end' : 'items-end justify-center p-0 sm:items-center sm:p-6')}>
                    <motion.div
                        className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    />
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        className={cn(
                            'relative flex max-h-[92vh] w-full flex-col overflow-hidden border border-white/10 bg-ink-900/95 shadow-2xl',
                            drawer ? 'h-full max-h-none max-w-xl sm:rounded-l-3xl' : cn('rounded-t-3xl sm:rounded-3xl', widths[size]),
                        )}
                        initial={drawer ? { x: '100%' } : { opacity: 0, y: 40, scale: 0.97 }}
                        animate={drawer ? { x: 0 } : { opacity: 1, y: 0, scale: 1 }}
                        exit={drawer ? { x: '100%' } : { opacity: 0, y: 30, scale: 0.97 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                    >
                        {(title || description) && (
                            <div className="flex items-start justify-between gap-4 border-b border-white/5 px-6 py-5">
                                <div>
                                    {title && <h2 className="font-display text-lg font-semibold text-white">{title}</h2>}
                                    {description && <p className="mt-1 text-sm text-ink-300">{description}</p>}
                                </div>
                                <button onClick={onClose} className="-mr-2 rounded-lg p-2 text-ink-300 hover:bg-white/5 hover:text-white" aria-label="Close">
                                    <X className="size-5" />
                                </button>
                            </div>
                        )}
                        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
                        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/5 bg-white/[0.02] px-6 py-4">{footer}</div>}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body,
    );
}
