import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Fingerprint, KeyRound, Laptop, LogOut, MapPin, Monitor, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import { api, errorMessage, fieldErrors, type ApiUser } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCountries } from '@/lib/queries';
import type { Session } from '@/lib/types';
import { cn, formatDate, initials, timeAgo } from '@/lib/utils';
import { Card, CardBody, CardHeader, PageHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';
import { PinInput } from '@/components/ui/PinInput';
import { Tabs } from '@/components/ui/Tabs';
import { ConfirmDialog } from '@/components/app/ConfirmDialog';

type Section = 'profile' | 'security' | 'devices';

export default function Settings() {
    const { user } = useAuth();
    const [section, setSection] = useState<Section>('profile');
    if (!user) return null;

    return (
        <div>
            <PageHeader eyebrow="Settings" title={user.role === 'admin' ? 'My profile' : 'Settings & security'} description="Your details, password, PIN and the devices signed in to your account." />

            <Card className="relative mb-6 overflow-hidden p-6">
                <div aria-hidden className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-[radial-gradient(circle,rgb(139_92_246/0.22),transparent_65%)]" />
                <div className="relative flex flex-wrap items-center gap-4">
                    <span className="grid size-16 place-items-center rounded-2xl bg-brand-gradient font-display text-xl font-semibold text-white shadow-glow">{initials(user.display_name)}</span>
                    <div className="min-w-0 flex-1">
                        <p className="font-display text-xl font-semibold text-white">{user.display_name}</p>
                        <p className="text-sm text-ink-300">{user.email}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            <Badge tone="brand">{user.role === 'admin' ? 'Administrator' : user.type === 'business' ? 'Business customer' : 'Personal customer'}</Badge>
                            {user.role === 'customer' && <Badge tone={user.has_pin ? 'success' : 'warning'}>{user.has_pin ? 'PIN set' : 'No PIN'}</Badge>}
                            {user.last_login_at && <Badge tone="neutral">Last sign-in {timeAgo(user.last_login_at)}</Badge>}
                        </div>
                    </div>
                </div>
            </Card>

            <Tabs
                className="mb-6"
                value={section}
                onChange={setSection}
                items={[
                    { value: 'profile', label: 'Profile' },
                    { value: 'security', label: 'Security' },
                    { value: 'devices', label: 'Devices' },
                ]}
            />

            {section === 'profile' && <ProfileSection user={user} />}
            {section === 'security' && (
                <div className="grid gap-6 lg:grid-cols-2">
                    <PasswordCard />
                    {user.role === 'customer' && <PinCard />}
                </div>
            )}
            {section === 'devices' && <DevicesCard />}
        </div>
    );
}

function ReadOnly({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div>
            <dt className="text-xs text-ink-400">{label}</dt>
            <dd className="mt-0.5 text-sm text-ink-100">{value || '—'}</dd>
        </div>
    );
}

function ProfileSection({ user }: { user: ApiUser }) {
    const { updateUser } = useAuth();
    const countries = useCountries();
    const [form, setForm] = useState({ phone: user.phone ?? '', street: user.address.street ?? '', postal_code: user.address.postal_code ?? '', city: user.address.city ?? '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const countryName = (code: string | null) => countries.data?.find((c) => c.code === code)?.name ?? code;

    const save = useMutation({
        mutationFn: async () => (await api.patch<{ data: ApiUser }>('/profile', { ...form, phone: form.phone.replace(/\s+/g, '') })).data.data,
        onSuccess: (u) => {
            updateUser(u);
            setErrors({});
            toast.success('Profile saved');
        },
        onError: (e) => {
            setErrors(fieldErrors(e));
            toast.error(errorMessage(e));
        },
    });

    const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const dirty = form.phone !== (user.phone ?? '') || form.street !== (user.address.street ?? '') || form.postal_code !== (user.address.postal_code ?? '') || form.city !== (user.address.city ?? '');

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <Card>
                <CardHeader title="Verified identity" description="Checked when your account was opened. Contact support to change these." actions={<ShieldCheck className="size-5 text-success-400" />} />
                <CardBody>
                    <dl className="grid grid-cols-2 gap-4">
                        <ReadOnly label="First name" value={user.first_name} />
                        <ReadOnly label="Last name" value={user.last_name} />
                        <ReadOnly label="Email" value={user.email} />
                        <ReadOnly label="Date of birth" value={user.date_of_birth ? formatDate(user.date_of_birth, false) : null} />
                        <ReadOnly label="Nationality" value={countryName(user.nationality)} />
                        <ReadOnly label="Customer since" value={formatDate(user.created_at, false)} />
                        {user.type === 'business' && (
                            <>
                                <ReadOnly label="Company" value={user.business_name} />
                                <ReadOnly label="Registration no." value={user.registration_number} />
                                <ReadOnly label="VAT number" value={user.vat_number} />
                            </>
                        )}
                    </dl>
                </CardBody>
            </Card>

            <Card>
                <CardHeader title="Contact details" description="Keep these current so we can reach you about your account." actions={<MapPin className="size-5 text-ink-400" />} />
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        save.mutate();
                    }}
                >
                    <CardBody className="space-y-4">
                        <Input label="Mobile phone" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+49 151 23456789" autoComplete="tel" />
                        <Input label="Street and number" value={form.street} onChange={set('street')} error={errors.street} autoComplete="street-address" />
                        <div className="grid grid-cols-[1fr_2fr] gap-3">
                            <Input label="Postal code" value={form.postal_code} onChange={set('postal_code')} error={errors.postal_code} autoComplete="postal-code" />
                            <Input label="City" value={form.city} onChange={set('city')} error={errors.city} autoComplete="address-level2" />
                        </div>
                        <ReadOnly label="Country" value={countryName(user.address.country)} />
                        <div className="flex justify-end">
                            <Button type="submit" loading={save.isPending} disabled={!dirty}>
                                Save changes
                            </Button>
                        </div>
                    </CardBody>
                </form>
            </Card>
        </div>
    );
}

function PasswordCard() {
    const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const queryClient = useQueryClient();

    const save = useMutation({
        mutationFn: async () => (await api.put<{ message: string; sessions_ended: number }>('/profile/password', form)).data,
        onSuccess: (res) => {
            toast.success(res.message);
            setForm({ current_password: '', password: '', password_confirmation: '' });
            setErrors({});
            void queryClient.invalidateQueries({ queryKey: ['sessions'] });
        },
        onError: (e) => {
            const f = fieldErrors(e);
            setErrors(Object.keys(f).length ? f : { current_password: errorMessage(e) });
        },
    });

    const set = (k: keyof typeof form) => (e: { target: { value: string } }) => {
        setForm((f) => ({ ...f, [k]: e.target.value }));
        setErrors((er) => ({ ...er, [k]: '' }));
    };

    const rules = [
        { ok: form.password.length >= 10, label: '10+ characters' },
        { ok: /[a-z]/.test(form.password) && /[A-Z]/.test(form.password), label: 'Upper & lower case' },
        { ok: /\d/.test(form.password), label: 'A number' },
        { ok: /[^A-Za-z0-9]/.test(form.password), label: 'A symbol' },
    ];

    return (
        <Card>
            <CardHeader title="Password" description="Changing it signs out every other device." actions={<KeyRound className="size-5 text-ink-400" />} />
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    save.mutate();
                }}
            >
                <CardBody className="space-y-4">
                    <Input label="Current password" type="password" autoComplete="current-password" value={form.current_password} onChange={set('current_password')} error={errors.current_password} />
                    <Input label="New password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
                    <div className="flex flex-wrap gap-1.5">
                        {rules.map((r) => (
                            <span key={r.label} className={cn('rounded-full px-2 py-0.5 text-[11px] ring-1 transition', r.ok ? 'bg-success-500/10 text-success-400 ring-success-400/25' : 'text-ink-400 ring-white/10')}>
                                {r.label}
                            </span>
                        ))}
                    </div>
                    <Input
                        label="Repeat new password"
                        type="password"
                        autoComplete="new-password"
                        value={form.password_confirmation}
                        onChange={set('password_confirmation')}
                        error={form.password_confirmation && form.password_confirmation !== form.password ? 'The passwords do not match.' : undefined}
                    />
                    <div className="flex justify-end">
                        <Button type="submit" loading={save.isPending} disabled={!form.current_password || !rules.every((r) => r.ok) || form.password !== form.password_confirmation}>
                            Change password
                        </Button>
                    </div>
                </CardBody>
            </form>
        </Card>
    );
}

function PinCard() {
    const { updateUser } = useAuth();
    const [current, setCurrent] = useState('');
    const [pin, setPin] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState<string | null>(null);

    const save = useMutation({
        mutationFn: async () => (await api.post<{ message: string; data: ApiUser }>('/profile/pin', { current_pin: current, pin, pin_confirmation: confirm })).data,
        onSuccess: (res) => {
            updateUser(res.data);
            toast.success('PIN changed');
            setCurrent('');
            setPin('');
            setConfirm('');
            setError(null);
        },
        onError: (e) => {
            const f = fieldErrors(e);
            setError(f.pin ?? f.current_pin ?? errorMessage(e));
            setCurrent('');
        },
    });

    return (
        <Card>
            <CardHeader title="Transaction PIN" description="Confirms payments, new payees and card details." actions={<Fingerprint className="size-5 text-ink-400" />} />
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    if (pin !== confirm) return setError('The new PINs do not match.');
                    save.mutate();
                }}
            >
                <CardBody className="space-y-5">
                    <div>
                        <p className="mb-2 text-[13px] font-medium text-ink-200">Current PIN</p>
                        <PinInput value={current} onChange={setCurrent} />
                    </div>
                    <div>
                        <p className="mb-2 text-[13px] font-medium text-ink-200">New PIN</p>
                        <PinInput value={pin} onChange={setPin} />
                    </div>
                    <div>
                        <p className="mb-2 text-[13px] font-medium text-ink-200">Repeat new PIN</p>
                        <PinInput value={confirm} onChange={setConfirm} error={confirm.length === 6 && confirm !== pin} />
                    </div>
                    {error && <p className="rounded-xl bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</p>}
                    <div className="flex justify-end">
                        <Button type="submit" loading={save.isPending} disabled={current.length !== 6 || pin.length !== 6 || confirm.length !== 6}>
                            Change PIN
                        </Button>
                    </div>
                </CardBody>
            </form>
        </Card>
    );
}

function DeviceIcon({ s }: { s: Session }) {
    const name = (s.device_name ?? '').toLowerCase();
    const Icon = s.client === 'mobile' || /iphone|android|ios/.test(name) ? Smartphone : /mac|windows|linux/.test(name) ? Laptop : Monitor;
    return (
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', s.current ? 'bg-brand-gradient text-white' : 'bg-white/5 text-ink-300')}>
            <Icon className="size-4.5" />
        </span>
    );
}

function DevicesCard() {
    const queryClient = useQueryClient();
    const [revokeAll, setRevokeAll] = useState(false);
    const [revoking, setRevoking] = useState<Session | null>(null);

    const sessions = useQuery({
        queryKey: ['sessions'],
        queryFn: async () => (await api.get<{ data: Session[] }>('/profile/sessions')).data.data,
    });

    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['sessions'] });
    const revokeOne = useMutation({
        mutationFn: (id: string) => api.delete(`/profile/sessions/${id}`),
        onSuccess: () => {
            toast.success('Device signed out');
            refresh();
        },
    });
    const revokeOthers = useMutation({
        mutationFn: async () => (await api.delete<{ message: string }>('/profile/sessions')).data,
        onSuccess: (res) => {
            toast.success(res.message);
            refresh();
        },
    });

    // Keep the "last active" times fresh while the page is open.
    useEffect(() => {
        const id = setInterval(refresh, 60_000);
        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const others = (sessions.data ?? []).filter((s) => !s.current).length;

    return (
        <Card>
            <CardHeader
                title="Signed-in devices"
                description="Each sign-in is a session with its own rotating refresh token. Signing a device out revokes it immediately."
                actions={
                    others > 0 && (
                        <Button size="sm" variant="danger" icon={<LogOut className="size-4" />} onClick={() => setRevokeAll(true)}>
                            Sign out all others
                        </Button>
                    )
                }
            />
            {sessions.isLoading ? (
                <div className="space-y-2 p-5">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-16" />
                    ))}
                </div>
            ) : (
                <ul className="divide-y divide-white/5">
                    {sessions.data?.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                            <DeviceIcon s={s} />
                            <div className="min-w-0 flex-1">
                                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                                    {s.device_name ?? (s.client === 'mobile' ? 'Mobile app' : 'Web browser')}
                                    {s.current && <Badge tone="success">This device</Badge>}
                                    <Badge tone="neutral">{s.client}</Badge>
                                </p>
                                <p className="mt-0.5 text-xs text-ink-400">
                                    {s.ip_address ?? 'Unknown IP'} · signed in {formatDate(s.created_at)} · active {timeAgo(s.last_used_at)}
                                </p>
                            </div>
                            {!s.current && (
                                <Button size="sm" variant="ghost" onClick={() => setRevoking(s)}>
                                    Sign out
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <div className="flex items-center gap-2 border-t border-white/5 px-5 py-3 text-xs text-ink-400 sm:px-6">
                <UserRound className="size-3.5" /> Don&apos;t recognise a device? Sign it out and change your password.
            </div>

            <ConfirmDialog
                open={revokeAll}
                title="Sign out all other devices?"
                description={`${others} other session${others === 1 ? '' : 's'} will end immediately. This device stays signed in.`}
                confirmLabel="Sign them out"
                tone="danger"
                onClose={() => setRevokeAll(false)}
                onConfirm={() => revokeOthers.mutateAsync()}
            />
            <ConfirmDialog
                open={!!revoking}
                title={`Sign out ${revoking?.device_name ?? 'this device'}?`}
                confirmLabel="Sign out"
                tone="danger"
                onClose={() => setRevoking(null)}
                onConfirm={() => revoking && revokeOne.mutateAsync(revoking.id)}
            />
        </Card>
    );
}
