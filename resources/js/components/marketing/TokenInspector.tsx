import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { KeyRound } from 'lucide-react';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/utils';
import { EASE_OUT } from './motion';

type Kind = 'access' | 'refresh' | 'action';
type Json = Record<string, string | number | boolean>;

/*
 * Decoded examples of the three credentials BankTech uses. The ids and times are
 * illustrative; the shape (claims, lifetimes, storage) matches what the API issues.
 */
const IAT = 1796227200;
// kid = RFC 7638 thumbprint of the signing key's public half (as published in the JWKS).
const HEADER: Json = { alg: 'RS256', typ: 'JWT', kid: '2SoU6JAJrcIq_UzDGIQT…' };

const TOKENS: Record<Kind, { title: string; lifetime: string; payload: Json; header?: Json; note: string; stamp?: string }> = {
    access: {
        title: 'Access token',
        lifetime: '15 min',
        header: HEADER,
        payload: { iss: 'https://banktech.test', aud: 'banktech-api', sub: '01JF8ZQ4M2N7', sid: '01JF90A1C3XK', typ: 'access', jti: '01JF91B7TQ2W', iat: IAT, exp: IAT + 900 },
        note: 'Signed with the private RSA key; any service can verify it with the public key from /.well-known/jwks.json. Lives in memory only, never in localStorage.',
    },
    refresh: {
        title: 'Refresh token',
        lifetime: '30 days',
        payload: { format: 'opaque random string', stored_as: 'SHA-256 hash', web: 'httpOnly; SameSite=Strict cookie', path: '/api/v1/auth', single_use: true, on_reuse: 'revoke whole session' },
        note: 'Not a JWT. Every refresh swaps it for a new one. If an old one is ever presented again, someone copied it, so the whole session family is revoked.',
        stamp: 'Rotated',
    },
    action: {
        title: 'Action token',
        lifetime: '5 min',
        header: HEADER,
        payload: { sub: '01JF8ZQ4M2N7', sid: '01JF90A1C3XK', typ: 'action', scope: 'payment', jti: '01JF93D2RV8P', iat: IAT, exp: IAT + 300 },
        note: 'Unlocked with your PIN for one scope. Sent once in the X-Action-Token header; its jti is then stored under a unique index, so a replay is refused.',
        stamp: 'Used',
    },
};

/**
 * Base64url of the JSON, like a real JWT segment. btoa() only accepts Latin-1, so the
 * text is encoded to UTF-8 bytes first (JWTs are base64url of UTF-8 JSON); otherwise any
 * character such as "…" or "€" throws InvalidCharacterError.
 */
const b64url = (value: Json) => {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
};

function JsonView({ value }: { value: Json }) {
    const entries = Object.entries(value);
    return (
        <pre className="overflow-x-auto font-mono text-[12px] leading-6 sm:text-[12.5px]">
            <span className="text-ink-400">{'{'}</span>
            {'\n'}
            {entries.map(([key, v], i) => (
                <span key={key}>
                    {'  '}
                    <span className="text-brand-300">"{key}"</span>
                    <span className="text-ink-400">: </span>
                    {typeof v === 'string' ? <span className="text-aqua-300">"{v}"</span> : <span className="text-warning-400">{String(v)}</span>}
                    {i < entries.length - 1 && <span className="text-ink-400">,</span>}
                    {'\n'}
                </span>
            ))}
            <span className="text-ink-400">{'}'}</span>
        </pre>
    );
}

export function TokenInspector({ className }: { className?: string }) {
    const [kind, setKind] = useState<Kind>('access');
    const token = TOKENS[kind];

    return (
        <div className={cn('glass relative overflow-hidden rounded-3xl', className)}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                    <KeyRound className="size-4 text-aqua-300" /> Token inspector
                </div>
                <Tabs
                    value={kind}
                    onChange={setKind}
                    items={[
                        { value: 'access', label: 'Access' },
                        { value: 'refresh', label: 'Refresh' },
                        { value: 'action', label: 'Action' },
                    ]}
                />
            </div>

            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={kind}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="relative space-y-4 p-5"
                >
                    {token.header ? (
                        <div className="rounded-xl border border-white/10 bg-ink-950/70 p-3 font-mono text-[11px] leading-5 break-all">
                            <span className="text-brand-300">{b64url(token.header)}</span>
                            <span className="text-ink-400">.</span>
                            <span className="text-aqua-300">{b64url(token.payload)}</span>
                            <span className="text-ink-400">.</span>
                            <span className="text-success-400">kF3x9QmR…RSA-SHA256-signature</span>
                        </div>
                    ) : (
                        <div className="rounded-xl border border-white/10 bg-ink-950/70 p-3 font-mono text-[11px] leading-5 break-all text-aqua-300">
                            rt_Qm9yZWFsLW9wYXF1ZS12YWx1ZS1vbmx5LXRoZS1zZXJ2ZXItY2FuLWNoZWNr
                        </div>
                    )}

                    <div className={cn('grid gap-4', token.header && 'sm:grid-cols-[auto_1fr]')}>
                        {token.header && (
                            <div>
                                <div className="mb-1 text-[10px] font-semibold tracking-widest text-ink-400 uppercase">Header</div>
                                <JsonView value={token.header} />
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="mb-1 text-[10px] font-semibold tracking-widest text-ink-400 uppercase">{token.header ? 'Payload' : 'Server-side record'}</div>
                            <JsonView value={token.payload} />
                        </div>
                    </div>

                    <div>
                        <div className="mb-1.5 flex justify-between text-[11px] text-ink-400">
                            <span>{token.title} lifetime</span>
                            <span className="text-white">{token.lifetime}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                            <motion.div
                                className="h-full rounded-full bg-brand-gradient"
                                initial={{ width: '100%' }}
                                animate={{ width: '6%' }}
                                transition={{ duration: 6, ease: 'linear', repeat: Infinity, repeatType: 'loop' }}
                            />
                        </div>
                    </div>

                    <p className="text-sm leading-relaxed text-ink-300">{token.note}</p>

                    {token.stamp && (
                        <motion.div
                            initial={{ opacity: 0, scale: 1.8, rotate: -24 }}
                            animate={{ opacity: 1, scale: 1, rotate: -12 }}
                            transition={{ delay: 0.6, type: 'spring', damping: 12, stiffness: 200 }}
                            className="absolute top-6 right-6 rounded-lg border-2 border-danger-400/80 px-3 py-1 font-display text-sm font-bold tracking-[0.2em] text-danger-400 uppercase"
                        >
                            {token.stamp}
                        </motion.div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
