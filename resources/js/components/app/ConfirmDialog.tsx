import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { errorMessage } from '@/lib/api';

/** Confirmation for consequential actions, optionally collecting a reason (reject, block ...). */
export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Confirm',
    tone = 'primary',
    reason,
    children,
    onConfirm,
    onClose,
}: {
    open: boolean;
    title: ReactNode;
    description?: ReactNode;
    confirmLabel?: string;
    tone?: 'primary' | 'danger' | 'success';
    reason?: { label: string; required?: boolean; placeholder?: string };
    children?: ReactNode;
    onConfirm: (reason: string) => Promise<unknown> | unknown;
    onClose: () => void;
}) {
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            setText('');
            setError(null);
        }
    }, [open]);

    const submit = async () => {
        if (reason?.required && text.trim().length < 3) {
            setError('Please give a short reason (at least 3 characters).');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            await onConfirm(text.trim());
            onClose();
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={busy ? () => {} : onClose}
            title={title}
            description={description}
            size="sm"
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={busy}>
                        Back
                    </Button>
                    <Button variant={tone} onClick={submit} loading={busy}>
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                {children}
                {reason && (
                    <Textarea
                        label={reason.label}
                        required={reason.required}
                        placeholder={reason.placeholder}
                        value={text}
                        maxLength={255}
                        rows={3}
                        onChange={(e) => setText(e.target.value)}
                    />
                )}
                {error && <p className="rounded-xl bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</p>}
            </div>
        </Modal>
    );
}
