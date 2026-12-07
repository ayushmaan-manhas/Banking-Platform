import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from './Card';

export type Column<T> = {
    key: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    className?: string;
    align?: 'left' | 'right' | 'center';
};

export function DataTable<T>({
    columns,
    rows,
    loading,
    empty,
    onRowClick,
    rowKey,
}: {
    columns: Column<T>[];
    rows: T[] | undefined;
    loading?: boolean;
    empty?: ReactNode;
    onRowClick?: (row: T) => void;
    rowKey: (row: T) => string;
}) {
    const align = (a?: string) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left');

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
                <thead>
                    <tr className="border-b border-white/5 text-xs tracking-wide text-ink-400 uppercase">
                        {columns.map((c) => (
                            <th key={c.key} className={cn('px-5 py-3 font-medium whitespace-nowrap sm:px-6', align(c.align), c.className)}>
                                {c.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {loading &&
                        Array.from({ length: 6 }).map((_, i) => (
                            <tr key={`s${i}`} className="border-b border-white/5">
                                {columns.map((c) => (
                                    <td key={c.key} className="px-5 py-4 sm:px-6">
                                        <Skeleton className="h-4 w-full max-w-[140px]" />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    {!loading &&
                        rows?.map((row) => (
                            <tr
                                key={rowKey(row)}
                                onClick={onRowClick ? () => onRowClick(row) : undefined}
                                className={cn('border-b border-white/5 transition-colors last:border-0', onRowClick && 'cursor-pointer hover:bg-white/[0.03]')}
                            >
                                {columns.map((c) => (
                                    <td key={c.key} className={cn('px-5 py-3.5 align-middle sm:px-6', align(c.align), c.className)}>
                                        {c.cell(row)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                </tbody>
            </table>
            {!loading && rows && rows.length === 0 && empty}
        </div>
    );
}

export type PageMeta = { current_page: number; last_page: number; total: number; per_page: number };

export function Pagination({ meta, onPage }: { meta?: PageMeta; onPage: (page: number) => void }) {
    if (!meta || meta.last_page <= 1) return null;
    return (
        <div className="flex items-center justify-between border-t border-white/5 px-5 py-3 text-sm text-ink-300 sm:px-6">
            <span>
                Page {meta.current_page} of {meta.last_page} · {meta.total} total
            </span>
            <div className="flex gap-1">
                <button
                    className="rounded-lg p-2 hover:bg-white/5 disabled:opacity-40"
                    disabled={meta.current_page <= 1}
                    onClick={() => onPage(meta.current_page - 1)}
                    aria-label="Previous page"
                >
                    <ChevronLeft className="size-4" />
                </button>
                <button
                    className="rounded-lg p-2 hover:bg-white/5 disabled:opacity-40"
                    disabled={meta.current_page >= meta.last_page}
                    onClick={() => onPage(meta.current_page + 1)}
                    aria-label="Next page"
                >
                    <ChevronRight className="size-4" />
                </button>
            </div>
        </div>
    );
}
