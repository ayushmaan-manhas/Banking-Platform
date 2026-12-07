import { useEffect, useState } from 'react';
import { Banknote } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage, fieldErrors } from '@/lib/api';
import { formatIban, money, toMinor } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { useAdminRefresh } from './common';

type Target = { id: string; name: string; iban: string | null; owner?: string | null };

/**
 * Credit a customer account from outside the bank (cash in, incoming wire...). Posts a
 * journal against the "incoming funds" system account, so the ledger still sums to zero.
 */
export function DepositDialog({ account, onClose }: { account: Target | null; onClose: () => void }) {
    const refresh = useAdminRefresh();
    const [amount, setAmount] = useState('');
    const [senderName, setSenderName] = useState('');
    const [senderIban, setSenderIban] = useState('');
    const [description, setDescription] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (account) {
            setAmount('');
            setSenderName('');
            setSenderIban('');
            setDescription('');
            setErrors({});
        }
    }, [account]);

    const minor = toMinor(amount);

    const submit = async () => {
        if (!account) return;
        if (!minor || minor <= 0) {
            setErrors({ amount_minor: 'Enter an amount such as 250.00' });
            return;
        }
        setBusy(true);
        setErrors({});
        try {
            await api.post(`/admin/accounts/${account.id}/deposit`, {
                amount_minor: minor,
                sender_name: senderName || null,
                sender_iban: senderIban.replace(/\s+/g, '') || null,
                description: description || null,
            });
            toast.success(`${money(minor)} credited`, { description: account.name });
            await refresh();
            onClose();
        } catch (e) {
            const fields = fieldErrors(e);
            setErrors(fields);
            if (!Object.keys(fields).length) toast.error(errorMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open={!!account}
            onClose={busy ? () => {} : onClose}
            title="Deposit funds"
            description={account ? `${account.name}${account.owner ? ` · ${account.owner}` : ''} · ${formatIban(account.iban)}` : undefined}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose} disabled={busy}>
                        Cancel
                    </Button>
                    <Button onClick={submit} loading={busy} icon={<Banknote className="size-4" />}>
                        Credit {minor ? money(minor) : 'account'}
                    </Button>
                </>
            }
        >
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    void submit();
                }}
            >
                <Input
                    label="Amount (EUR)"
                    required
                    inputMode="decimal"
                    autoFocus
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    error={errors.amount_minor}
                    leading={<span className="text-sm">€</span>}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="Sender name" placeholder="e.g. Employer GmbH" maxLength={140} value={senderName} onChange={(e) => setSenderName(e.target.value)} error={errors.sender_name} />
                    <Input label="Sender IBAN" placeholder="Optional" value={senderIban} onChange={(e) => setSenderIban(e.target.value.toUpperCase())} error={errors.sender_iban} />
                </div>
                <Input label="Description" placeholder="Shown on the customer's statement" maxLength={140} value={description} onChange={(e) => setDescription(e.target.value)} error={errors.description} />
                <button type="submit" hidden />
            </form>
        </Modal>
    );
}
