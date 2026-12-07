import type { ApiUser } from '@/lib/api';
import type { Account, Card, Payee, Session, Ticket, Transaction } from '@/lib/types';

/** Admin-only response shapes (see app/Http/Controllers/Api/V1/Admin). Money is integer cents. */

export type AdminCustomer = ApiUser & {
    accounts?: Account[];
    accounts_count?: number;
    cards_count?: number;
};

export type CustomerDetail = {
    data: AdminCustomer;
    cards: Card[];
    payees: Payee[];
    transactions: Transaction[];
    tickets: Ticket[];
    sessions: Session[];
};

export type QueueCounts = {
    registrations: number;
    transactions: number;
    payees: number;
    cards: number;
    tickets: number;
    messages: number;
};

export type DashboardData = {
    customers: { total: number; active: number; new_this_month: number };
    queues: QueueCounts;
    money: {
        customer_balances_minor: number;
        held_minor: number;
        accounts: number;
        fee_revenue_minor: number;
        volume_30d_minor: number;
        fees_30d_minor: number;
    };
    series: { date: string; out_minor: number; deposits_minor: number; fees_minor: number; count: number }[];
    ledger: { balanced: boolean; ledger_sum_minor: number; mismatched_accounts: number; entries: number };
    system_accounts: { id: string; system_code: string; name: string; balance_minor: number }[];
    pending: Transaction[];
    activity: { id: number; action: string; actor: string; subject_type: string | null; created_at: string }[];
};

export type FeeRule = {
    id: number;
    transaction_type: string;
    flat_minor: number;
    percent_bp: number;
    min_minor: number | null;
    max_minor: number | null;
    updated_at: string | null;
};

export type BankSettings = {
    auto_approve_internal_max_minor: number;
    auto_approve_instant_max_minor: number;
    sepa_instant_max_minor: number;
    document_required_over_minor: number;
    payees_auto_approve: boolean;
    daily_outgoing_limit_minor: number;
    max_card_daily_limit_minor: number;
};

export type Announcement = {
    id: string;
    title: string;
    body: string;
    level: 'info' | 'success' | 'warning' | 'danger';
    author: string | null;
    recipients_count: number | null;
    delivered_at: string | null;
    created_at: string;
};

export type ContactMessage = {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    ip_address: string | null;
    read_at: string | null;
    created_at: string;
};

export type AuditEntry = {
    id: number;
    action: string;
    actor: { id: string; name: string; role: string } | null;
    subject_type: string | null;
    subject_id: string | null;
    ip_address: string | null;
    meta: Record<string, unknown> | null;
    created_at: string;
};
