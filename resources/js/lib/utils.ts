import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

/** Money travels as integer cents ("minor units"); format only at the edge. */
export function money(minor: number | null | undefined, opts: { sign?: boolean } = {}): string {
    if (minor === null || minor === undefined) return '—';
    const text = eur.format(Math.abs(minor) / 100);
    if (!opts.sign) return minor < 0 ? `−${text}` : text;
    return minor < 0 ? `−${text}` : `+${text}`;
}

/** "12.50" / "12,50" -> 1250 cents, or null when not a valid amount. */
export function toMinor(input: string | number): number | null {
    const normalized = String(input).trim().replace(/\s/g, '').replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
    const [whole, frac = ''] = normalized.split('.');
    return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

/** DE89 3704 0044 0532 0130 00 */
export function formatIban(iban: string | null | undefined): string {
    return (iban ?? '').replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim();
}

export function maskIban(iban: string | null | undefined): string {
    const compact = (iban ?? '').replace(/\s+/g, '');
    return compact.length > 8 ? `${compact.slice(0, 4)} •••• ${compact.slice(-4)}` : compact;
}

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

export function formatDate(value: string | null | undefined, withTime = true): string {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : (withTime ? dateTime : dateOnly).format(d);
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "3 min ago", "yesterday", "in 2 days" */
export function timeAgo(value: string | null | undefined): string {
    if (!value) return '—';
    const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
    const abs = Math.abs(seconds);
    if (abs < 45) return 'just now';
    if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute');
    if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour');
    if (abs < 86400 * 30) return relative.format(Math.round(seconds / 86400), 'day');
    return formatDate(value, false);
}

/** 1500 bp-style fee description: "€1.00", "€15.00 + 0.1 %", "free". */
export function feeLabel(fee: { flat_minor: number; percent_bp: number } | null | undefined): string {
    if (!fee || (fee.flat_minor === 0 && fee.percent_bp === 0)) return 'Free';
    const parts = [];
    if (fee.flat_minor) parts.push(money(fee.flat_minor));
    if (fee.percent_bp) parts.push(`${(fee.percent_bp / 100).toLocaleString('en', { maximumFractionDigits: 2 })} %`);
    return parts.join(' + ');
}

/** Cents -> "12.50" for an input field. */
export function minorToInput(minor: number | null | undefined): string {
    return minor === null || minor === undefined ? '' : (minor / 100).toFixed(2);
}

export function initials(name: string | null | undefined): string {
    return (name ?? '?')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('');
}

/** A fresh idempotency key per payment attempt (same key on retries of that attempt). */
export function idempotencyKey(): string {
    return crypto.randomUUID();
}
