<?php

return [
    'currency' => 'EUR',

    // Fictional German bank identity used to issue IBANs:
    // DE + 2 check digits + 8-digit bank code (BLZ) + 10-digit account number.
    'country' => 'DE',
    'bank_code' => env('BANKTECH_BANK_CODE', '50050999'),
    'bic' => env('BANKTECH_BIC', 'BTECDEFFXXX'),
    'bank_name' => 'BankTech',

    // Card issuing (fictional BIN; PANs are Luhn-valid but not real cards).
    'card_bin' => '400012',
    'card_validity_years' => 4,

    // System (bank-owned) accounts. Every journal moves money between these and
    // customer accounts, so the whole ledger always sums to zero.
    'system_accounts' => [
        'fee_revenue' => 'Fee revenue',
        'sepa_settlement' => 'SEPA settlement (outgoing)',
        'swift_settlement' => 'SWIFT settlement (outgoing)',
        'incoming_settlement' => 'Incoming funds (deposits)',
    ],

    // Defaults for the admin-editable settings table (see SettingsService).
    'settings' => [
        'auto_approve_internal_max_minor' => 100000,   // internal transfers <= 1,000 EUR settle instantly
        'auto_approve_instant_max_minor' => 50000,     // SEPA Instant <= 500 EUR settles instantly
        'sepa_instant_max_minor' => 10000000,          // SEPA Instant scheme cap: 100,000 EUR
        'document_required_over_minor' => 1000000,     // supporting document from 10,000 EUR
        'payees_auto_approve' => false,                // false: an admin reviews every new payee
        'daily_outgoing_limit_minor' => 5000000,       // 50,000 EUR per customer per day
        'max_card_daily_limit_minor' => 1000000,       // customers can raise card limits up to 10,000 EUR
    ],

    // Default fee table (seeded, then admin-editable). percent_bp: 1 bp = 0.01 %.
    'fees' => [
        'internal_transfer' => ['flat_minor' => 0, 'percent_bp' => 0, 'min_minor' => null, 'max_minor' => null],
        'sepa' => ['flat_minor' => 100, 'percent_bp' => 0, 'min_minor' => null, 'max_minor' => null],
        'sepa_instant' => ['flat_minor' => 250, 'percent_bp' => 0, 'min_minor' => null, 'max_minor' => null],
        'swift' => ['flat_minor' => 1500, 'percent_bp' => 10, 'min_minor' => 1500, 'max_minor' => 15000],
    ],

    'swift_purposes' => [
        'goods' => 'Payment for goods',
        'services' => 'Payment for services',
        'salary' => 'Salary / payroll',
        'family_support' => 'Family support',
        'rent' => 'Rent',
        'education' => 'Education',
        'medical' => 'Medical expenses',
        'investment' => 'Investment',
        'loan_repayment' => 'Loan repayment',
        'other' => 'Other',
    ],
];
