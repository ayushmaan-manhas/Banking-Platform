/** Shapes returned by the BankTech API (see app/Http/Resources). Money is always integer cents. */

export type Account = {
    id: string;
    kind: 'customer' | 'system';
    system_code: string | null;
    name: string;
    iban: string | null;
    bic: string | null;
    currency: 'EUR';
    status: 'active' | 'frozen' | 'closed';
    balance_minor: number;
    held_minor: number;
    available_minor: number;
    created_at: string;
    closed_at: string | null;
    user?: { id: string; name: string; email: string } | null;
};

export type TransactionType = 'internal_transfer' | 'sepa' | 'sepa_instant' | 'swift' | 'deposit';
export type TransactionStatus = 'pending' | 'completed' | 'rejected' | 'cancelled' | 'reversed';

export type LedgerLine = {
    id: number;
    journal_id: string;
    account: string | null;
    account_name: string | null;
    amount_minor: number;
    balance_after_minor: number;
    entry_type: string;
    created_at: string;
};

export type Transaction = {
    id: string;
    reference: string;
    type: TransactionType;
    type_label: string;
    direction: 'in' | 'out';
    status: TransactionStatus;
    amount_minor: number;
    fee_minor: number;
    total_minor: number;
    currency: 'EUR';
    counterparty: { name: string | null; iban: string | null; account_number: string | null; bic: string | null; country: string | null };
    description: string | null;
    purpose: string | null;
    end_to_end_id: string | null;
    has_document: boolean;
    initiated_via: 'customer' | 'admin';
    decision_reason: string | null;
    decided_at: string | null;
    completed_at: string | null;
    created_at: string;
    linked_transaction_id: string | null;
    account?: { id: string; name: string; iban: string | null };
    user?: { id: string; name: string; email: string } | null;
    decider?: string | null;
    ledger_entries?: LedgerLine[];
};

export type Payee = {
    id: string;
    type: 'individual' | 'business';
    name: string;
    nickname: string | null;
    iban: string | null;
    account_number: string | null;
    bic: string | null;
    country: string;
    country_name: string;
    email: string | null;
    is_internal: boolean;
    is_sepa: boolean;
    status: 'pending' | 'active' | 'rejected';
    rejection_reason: string | null;
    reviewed_at: string | null;
    created_at: string;
    user?: { id: string; name: string; email: string };
};

export type CardStatus = 'requested' | 'shipped' | 'active' | 'frozen' | 'blocked' | 'rejected' | 'cancelled';

export type Card = {
    id: string;
    type: 'virtual' | 'physical';
    network: string;
    cardholder_name: string;
    masked_pan: string | null;
    last4: string | null;
    expiry: string | null;
    status: CardStatus;
    design: 'aurora' | 'midnight' | 'sunset' | 'glacier';
    daily_limit_minor: number;
    online_payments: boolean;
    contactless: boolean;
    decision_reason: string | null;
    requested_at: string | null;
    issued_at: string | null;
    frozen_at: string | null;
    account?: { id: string; name: string; iban: string | null };
    user?: { id: string; name: string; email: string };
};

export type CardDetails = { pan: string; cvv: string; expiry_month: number; expiry_year: number; cardholder_name: string };

export type TicketMessage = {
    id: number;
    body: string;
    is_staff: boolean;
    author: string;
    attachment_name: string | null;
    created_at: string;
};

export type Ticket = {
    id: string;
    reference: string;
    subject: string;
    category: string;
    category_label: string;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    status: 'open' | 'answered' | 'closed';
    last_reply_at: string | null;
    last_reply_by: 'customer' | 'staff' | null;
    closed_at: string | null;
    created_at: string;
    messages_count?: number;
    transaction?: { id: string; reference: string; amount_minor: number; status: string } | null;
    user?: { id: string; name: string; email: string };
    messages?: TicketMessage[];
};

export type AppNotification = {
    id: string;
    kind: string;
    title: string;
    body: string;
    level: 'info' | 'success' | 'warning' | 'danger';
    link: string | null;
    read_at: string | null;
    created_at: string;
};

export type Quote = {
    type: TransactionType;
    type_label: string;
    amount_minor: number;
    fee_minor: number;
    total_minor: number;
    currency: 'EUR';
    available_minor: number;
    available_after_minor: number;
    sufficient_funds: boolean;
    requires_review: boolean;
    requires_document: boolean;
    document_threshold_minor: number;
    arrival: string;
    recipient: { name: string; iban: string | null; account_number: string | null; bic: string | null; country: string };
};

export type Country = { code: string; name: string; sepa: boolean; iban_length: number | null };

export type AppConfig = {
    bank: { name: string; bic: string; currency: 'EUR' };
    payment_types: { value: TransactionType; label: string; arrival: string; fee: { flat_minor: number; percent_bp: number; min_minor: number | null; max_minor: number | null } | null }[];
    swift_purposes: { value: string; label: string }[];
    ticket_categories: { value: string; label: string }[];
    limits: {
        sepa_instant_max_minor: number;
        document_required_over_minor: number;
        daily_outgoing_limit_minor: number;
        max_card_daily_limit_minor: number;
    };
};

export type Registration = {
    id: string;
    reference: string;
    type: 'individual' | 'business';
    first_name: string;
    last_name: string;
    name: string;
    email: string;
    phone: string;
    date_of_birth: string;
    age: number;
    nationality: string;
    address: { street: string; postal_code: string; city: string; country: string };
    business_name: string | null;
    registration_number: string | null;
    vat_number: string | null;
    id_document_type: string;
    id_document_number: string;
    id_document_mime: string;
    status: 'pending' | 'approved';
    ip_address: string | null;
    reviewed_at: string | null;
    reviewer?: string | null;
    created_at: string;
};

export type Session = {
    id: string;
    client: 'web' | 'mobile';
    device_name: string | null;
    ip_address: string | null;
    last_used_at: string | null;
    created_at: string;
    expires_at?: string;
    current?: boolean;
};
