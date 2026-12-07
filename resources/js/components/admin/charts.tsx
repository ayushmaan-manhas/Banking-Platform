import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { money } from '@/lib/utils';
import type { DashboardData } from './types';

/**
 * Series colours validated for the dark surface (#0e111b) with the dataviz palette check:
 * lightness band, chroma, CVD separation and contrast all pass for this pair.
 */
export const SERIES = {
    volume: { color: '#9a72f8', label: 'Payments out' },
    deposits: { color: '#65a30d', label: 'Deposits in' },
} as const;

const GRID = 'rgb(255 255 255 / 0.06)';
const AXIS = '#6b76a3'; // ink-400

const day = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' });
const compact = new Intl.NumberFormat('de-DE', { notation: 'compact', style: 'currency', currency: 'EUR', maximumFractionDigits: 1 });

const tickDate = (value: string) => day.format(new Date(value));
const tickMoney = (minor: number) => compact.format(minor / 100);

type TipEntry = { name?: string; value?: number; color?: string; dataKey?: string | number };

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TipEntry[]; label?: string }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-xl border border-white/10 bg-ink-900/95 px-3 py-2.5 text-xs shadow-2xl backdrop-blur-xl">
            <div className="mb-1.5 font-medium text-white">{label ? day.format(new Date(label)) : ''}</div>
            <div className="space-y-1">
                {payload.map((p) => (
                    <div key={String(p.dataKey)} className="flex items-center justify-between gap-6">
                        <span className="flex items-center gap-2 text-ink-300">
                            <span className="size-2 rounded-full" style={{ background: p.color }} />
                            {p.name}
                        </span>
                        <span className="font-medium text-ink-100 tabular-nums">{money(p.value ?? 0)}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Two series on ONE money axis (same unit, same scale). Fees live in their own chart. */
export function VolumeChart({ series }: { series: DashboardData['series'] }) {
    return (
        <div className="h-72 w-full" role="img" aria-label="Daily payments out and deposits in over the last 30 days">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="fill-volume" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={SERIES.volume.color} stopOpacity={0.18} />
                            <stop offset="100%" stopColor={SERIES.volume.color} stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="fill-deposits" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={SERIES.deposits.color} stopOpacity={0.16} />
                            <stop offset="100%" stopColor={SERIES.deposits.color} stopOpacity={0.02} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid stroke={GRID} vertical={false} />
                    <XAxis dataKey="date" tickFormatter={tickDate} tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tickFormatter={tickMoney} tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} width={64} />
                    <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(255 255 255 / 0.2)', strokeWidth: 1 }} />
                    <Area
                        type="monotone"
                        dataKey="out_minor"
                        name={SERIES.volume.label}
                        stroke={SERIES.volume.color}
                        strokeWidth={2}
                        fill="url(#fill-volume)"
                        activeDot={{ r: 4, strokeWidth: 2, stroke: '#0e111b' }}
                    />
                    <Area
                        type="monotone"
                        dataKey="deposits_minor"
                        name={SERIES.deposits.label}
                        stroke={SERIES.deposits.color}
                        strokeWidth={2}
                        fill="url(#fill-deposits)"
                        activeDot={{ r: 4, strokeWidth: 2, stroke: '#0e111b' }}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

export function FeesChart({ series }: { series: DashboardData['series'] }) {
    return (
        <div className="h-40 w-full" role="img" aria-label="Fees earned per day over the last 30 days">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
                    <CartesianGrid stroke={GRID} vertical={false} />
                    <XAxis dataKey="date" hide />
                    <YAxis tickFormatter={tickMoney} tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} width={52} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} />
                    {/* Neutral ink: fees are a different entity from either series above. */}
                    <Bar dataKey="fees_minor" name="Fees" fill="#9aa3c7" radius={[4, 4, 0, 0]} maxBarSize={14} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export function Legend() {
    return (
        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-300">
            {Object.values(SERIES).map((s) => (
                <span key={s.label} className="flex items-center gap-2">
                    <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
                    {s.label}
                </span>
            ))}
        </div>
    );
}
