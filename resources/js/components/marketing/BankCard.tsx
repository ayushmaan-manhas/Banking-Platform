import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionStyle } from 'motion/react';
import { BadgeCheck, Nfc, Send, ShieldCheck, Snowflake } from 'lucide-react';
import { cn, money } from '@/lib/utils';
import { EASE_OUT } from './motion';

export type CardTone = 'violet' | 'aqua' | 'graphite' | 'sunset';
type Tone = CardTone;

const TONES: Record<Tone, string> = {
    violet: 'bg-[linear-gradient(135deg,#120d2e_0%,#3a1c8c_48%,#0b6f86_100%)] shadow-[0_30px_80px_-24px_rgb(139_92_246/0.6)]',
    aqua: 'bg-[linear-gradient(135deg,#04222b_0%,#0b6f86_50%,#5b2fd0_100%)] shadow-[0_30px_80px_-24px_rgb(34_211_238/0.45)]',
    graphite: 'bg-[linear-gradient(135deg,#0b0d16_0%,#1c2135_55%,#2a3150_100%)] shadow-[0_30px_80px_-24px_rgb(0_0_0/0.7)]',
    sunset: 'bg-[linear-gradient(135deg,#2a0a1e_0%,#9d2b54_50%,#f08a4b_100%)] shadow-[0_30px_80px_-24px_rgb(240_138_75/0.45)]',
};

/** Card design names stored by the API -> artwork tone. */
export const DESIGN_TONE: Record<string, Tone> = { aurora: 'violet', midnight: 'graphite', glacier: 'aqua', sunset: 'sunset' };

function Chip({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 48 36" className={className} aria-hidden>
            <defs>
                <linearGradient id="bt-chip-gold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#f6e7bb" />
                    <stop offset="0.5" stopColor="#c9a24a" />
                    <stop offset="1" stopColor="#f1d98a" />
                </linearGradient>
            </defs>
            <rect x="1" y="1" width="46" height="34" rx="7" fill="url(#bt-chip-gold)" />
            <path d="M1 12h14M1 24h14M33 12h14M33 24h14M15 1v34M33 1v34M15 18h18" stroke="#7d5f1d" strokeOpacity="0.55" strokeWidth="1.2" fill="none" />
        </svg>
    );
}

/** The card artwork itself: no behaviour, reused by the hero, the reflection and the feature tiles. */
export function BankCardFace({
    holder = 'Alex Morgan',
    last4 = '2026',
    expiry = '12/29',
    label = 'Virtual debit',
    tone = 'violet',
    size = 'md',
    frozen = false,
    className,
}: {
    holder?: string;
    last4?: string;
    expiry?: string;
    label?: string;
    tone?: Tone;
    size?: 'sm' | 'md';
    frozen?: boolean;
    className?: string;
}) {
    const sm = size === 'sm';
    return (
        <div className={cn('relative aspect-[1.586/1] w-full overflow-hidden border border-white/15 text-white', sm ? 'rounded-2xl p-4' : 'rounded-[22px] p-6 sm:p-7', TONES[tone], className)}>
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgb(255_255_255/0.22),transparent_45%)]" />
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]" viewBox="0 0 400 252" preserveAspectRatio="none">
                {Array.from({ length: 9 }).map((_, i) => (
                    <path key={i} d={`M-20 ${60 + i * 18} C 120 ${10 + i * 22}, 260 ${200 - i * 8}, 420 ${120 + i * 10}`} stroke="white" strokeWidth="0.6" fill="none" />
                ))}
            </svg>

            <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                    <span className={cn('font-display font-semibold tracking-tight', sm ? 'text-sm' : 'text-lg')}>BankTech</span>
                    <span className={cn('rounded-full border border-white/20 bg-white/10 font-semibold tracking-[0.16em] uppercase', sm ? 'px-2 py-px text-[8px]' : 'px-2.5 py-0.5 text-[10px]')}>
                        {label}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    <Chip className={sm ? 'h-5 w-7' : 'h-8 w-11'} />
                    <Nfc className={cn('text-white/80', sm ? 'size-4' : 'size-6')} />
                </div>
                <div>
                    <div className={cn('font-display tracking-[0.16em] tabular-nums', sm ? 'text-xs' : 'text-lg sm:text-xl')}>•••• •••• •••• {last4}</div>
                    <div className={cn('flex items-end justify-between tracking-[0.14em] uppercase', sm ? 'mt-1.5 text-[8px]' : 'mt-3 text-[11px]')}>
                        <div>
                            {!sm && <div className="text-[9px] text-white/50">Card holder</div>}
                            <div className="mt-0.5 font-medium">{holder}</div>
                        </div>
                        <div>
                            {!sm && <div className="text-[9px] text-white/50">Expires</div>}
                            <div className="mt-0.5 font-medium tabular-nums">{expiry}</div>
                        </div>
                        <span className={cn('font-display font-bold tracking-tight normal-case', sm ? 'text-[10px]' : 'text-base')}>EUR</span>
                    </div>
                </div>
            </div>

            {frozen && (
                <div className="absolute inset-0 grid place-items-center bg-ink-950/45 backdrop-blur-[2px]">
                    <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white">
                        <Snowflake className="size-3.5" /> Frozen
                    </span>
                </div>
            )}
        </div>
    );
}

function FloatingChip({ icon, title, detail, tone, className, style, delay }: { icon: ReactNode; title: string; detail: string; tone: 'aqua' | 'lime' | 'brand'; className?: string; style?: MotionStyle; delay: number }) {
    const tones = {
        aqua: 'bg-aqua-400/15 text-aqua-300',
        lime: 'bg-success-500/15 text-success-400',
        brand: 'bg-brand-500/20 text-brand-200',
    } as const;
    return (
        <motion.div style={style} className={cn('absolute z-10', className)}>
            <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay, duration: 0.9, ease: EASE_OUT }}
                className="glass flex items-center gap-3 rounded-2xl px-3.5 py-2.5 pr-5"
            >
                <span className={cn('grid size-9 place-items-center rounded-xl', tones[tone])}>{icon}</span>
                <span className="block">
                    <span className="block text-[13px] font-medium whitespace-nowrap text-white">{title}</span>
                    <span className="block text-xs whitespace-nowrap text-ink-300">{detail}</span>
                </span>
            </motion.div>
        </motion.div>
    );
}

const mirrorFade = 'linear-gradient(to bottom, rgb(0 0 0 / 0.42), transparent 58%)';
const float = { duration: 7, repeat: Infinity, ease: 'easeInOut' } as const;

/**
 * Hero card: tilts towards the cursor with a moving glare and stands on a glossy floor.
 *
 * The reflection is a real, flipped copy of the card faded out with a CSS mask, so it works
 * in every browser (-webkit-box-reflect does not exist in Firefox). A reflection of a card
 * tilted by rotateX(a) is the flipped card tilted by rotateX(-a), so the copy gets the
 * negated X rotation and moves the opposite way when the card floats.
 */
export function HeroCard({ chips = true, className }: { chips?: boolean; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const px = useMotionValue(0.5);
    const py = useMotionValue(0.5);
    const sx = useSpring(px, { stiffness: 140, damping: 18, mass: 0.5 });
    const sy = useSpring(py, { stiffness: 140, damping: 18, mass: 0.5 });

    const rotateY = useTransform(sx, [0, 1], [-18, 18]);
    const rotateX = useTransform(sy, [0, 1], [14, -14]);
    const mirrorRotateX = useTransform(rotateX, (v) => -v);
    const glareX = useTransform(sx, [0, 1], [0, 100]);
    const glareY = useTransform(sy, [0, 1], [0, 100]);
    const glare = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.3), transparent 50%)`;

    // Chips drift a little with the pointer for depth (opposite directions = parallax).
    const nearX = useTransform(sx, [0, 1], [-16, 16]);
    const nearY = useTransform(sy, [0, 1], [-12, 12]);
    const farX = useTransform(sx, [0, 1], [10, -10]);
    const farY = useTransform(sy, [0, 1], [8, -8]);

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        if (reduce || e.pointerType !== 'mouse') return;
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        px.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
        py.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    };

    const onLeave = () => {
        px.set(0.5);
        py.set(0.5);
    };

    return (
        <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={cn('relative select-none [perspective:1200px]', className)}>
            <motion.div animate={reduce ? undefined : { y: [0, -12, 0] }} transition={float}>
                <motion.div style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }} className="relative">
                    <BankCardFace />
                    <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[22px] mix-blend-soft-light" style={{ background: glare }} />
                </motion.div>
            </motion.div>

            {/* Glossy floor line + mirror copy (absolutely placed so it takes no layout space). */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full">
                <div className="mx-auto mt-2 h-px w-3/4 bg-linear-to-r from-transparent via-white/25 to-transparent" />
                <div className="mt-3" style={{ maskImage: mirrorFade, WebkitMaskImage: mirrorFade }}>
                    <motion.div animate={reduce ? undefined : { y: [0, 12, 0] }} transition={float}>
                        <motion.div style={{ rotateX: mirrorRotateX, rotateY }}>
                            <div className="opacity-70 blur-[1px]" style={{ transform: 'scaleY(-1)' }}>
                                <BankCardFace />
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </div>

            {chips && (
                <>
                    <FloatingChip
                        className="-top-10 -right-3 hidden sm:block lg:-right-8"
                        style={{ x: farX, y: farY }}
                        delay={0.9}
                        tone="brand"
                        icon={<BadgeCheck className="size-4.5" />}
                        title="Account approved"
                        detail="IBAN issued by BankTech"
                    />
                    <FloatingChip
                        className="top-1/2 -left-6 sm:-left-14"
                        style={{ x: nearX, y: nearY }}
                        delay={1.1}
                        tone="aqua"
                        icon={<ShieldCheck className="size-4.5" />}
                        title="PIN verified"
                        detail="Action token · used once"
                    />
                    <FloatingChip
                        className="-right-2 -bottom-8 sm:-right-10"
                        style={{ x: farX, y: nearY }}
                        delay={1.3}
                        tone="lime"
                        icon={<Send className="size-4.5" />}
                        title="SEPA Instant sent"
                        detail={money(-24000)}
                    />
                </>
            )}
        </div>
    );
}
