<?php

use App\Http\Controllers\Api\V1\Admin;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Customer;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\PublicController;
use Illuminate\Support\Facades\Route;

/*
| BankTech API v1 — one API for the web SPA and mobile apps.
| Versioned in the URL so a v2 can ship without breaking installed mobile apps.
*/
Route::prefix('v1')->group(function () {

    // ----------------------------------------------------------------- public
    Route::get('meta/countries', [PublicController::class, 'countries']);
    Route::get('meta/config', [PublicController::class, 'config']);
    Route::post('registrations', [PublicController::class, 'register'])->middleware('throttle:registration');
    Route::post('contact', [PublicController::class, 'contact'])->middleware('throttle:contact');

    // ------------------------------------------------------------------- auth
    Route::prefix('auth')->group(function () {
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
        Route::post('refresh', [AuthController::class, 'refresh'])->middleware('throttle:refresh');
        Route::post('logout', [AuthController::class, 'logout']);

        Route::middleware('auth:api')->group(function () {
            Route::get('me', [AuthController::class, 'me']);
            Route::post('step-up', [AuthController::class, 'stepUp'])->middleware('throttle:step-up');
        });
    });

    Route::middleware(['auth:api', 'throttle:api'])->group(function () {

        // ------------------------------------------- self-service (all roles)
        Route::patch('profile', [ProfileController::class, 'update']);
        Route::put('profile/password', [ProfileController::class, 'password']);
        Route::post('profile/pin', [ProfileController::class, 'pin'])->middleware('throttle:step-up');
        Route::get('profile/sessions', [ProfileController::class, 'sessions']);
        Route::delete('profile/sessions', [ProfileController::class, 'revokeOtherSessions']);
        Route::delete('profile/sessions/{id}', [ProfileController::class, 'revokeSession']);

        Route::get('notifications', [NotificationController::class, 'index']);
        Route::get('notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('notifications/{id}/read', [NotificationController::class, 'read']);

        // ------------------------------------------------------------ customer
        Route::middleware('role:customer')->group(function () {
            Route::get('overview', Customer\OverviewController::class);

            Route::get('accounts', [Customer\AccountController::class, 'index']);
            Route::get('accounts/{id}', [Customer\AccountController::class, 'show']);
            Route::get('accounts/{id}/statement', [Customer\AccountController::class, 'statement']);

            Route::get('transactions', [Customer\TransactionController::class, 'index']);
            Route::get('transactions/{id}', [Customer\TransactionController::class, 'show']);
            Route::post('transactions/{id}/cancel', [Customer\TransactionController::class, 'cancel']);

            Route::post('payments/quote', [Customer\TransactionController::class, 'quote']);
            Route::post('payments', [Customer\TransactionController::class, 'store'])
                ->middleware(['throttle:payments', 'step-up:payment']);

            Route::get('payees', [Customer\PayeeController::class, 'index']);
            Route::get('payees/lookup', [Customer\PayeeController::class, 'lookupIban']);
            Route::post('payees', [Customer\PayeeController::class, 'store'])->middleware('step-up:payee');
            Route::patch('payees/{id}', [Customer\PayeeController::class, 'update']);
            Route::delete('payees/{id}', [Customer\PayeeController::class, 'destroy']);

            Route::get('cards', [Customer\CardController::class, 'index']);
            Route::post('cards', [Customer\CardController::class, 'store']);
            Route::patch('cards/{id}', [Customer\CardController::class, 'settings']);
            Route::post('cards/{id}/freeze', [Customer\CardController::class, 'freeze']);
            Route::post('cards/{id}/unfreeze', [Customer\CardController::class, 'unfreeze']);
            Route::post('cards/{id}/activate', [Customer\CardController::class, 'activate']);
            Route::post('cards/{id}/cancel', [Customer\CardController::class, 'cancel']);
            Route::post('cards/{id}/reveal', [Customer\CardController::class, 'reveal'])->middleware('step-up:card_reveal');

            Route::get('tickets', [Customer\TicketController::class, 'index']);
            Route::post('tickets', [Customer\TicketController::class, 'store']);
            Route::get('tickets/{id}', [Customer\TicketController::class, 'show']);
            Route::post('tickets/{id}/messages', [Customer\TicketController::class, 'reply']);
            Route::post('tickets/{id}/close', [Customer\TicketController::class, 'close']);
            Route::get('tickets/{id}/messages/{message}/attachment', [Customer\TicketController::class, 'attachment'])->whereNumber('message');
        });

        // --------------------------------------------------------------- admin
        Route::prefix('admin')->middleware('role:admin')->group(function () {
            Route::get('dashboard', Admin\DashboardController::class);
            Route::get('queues', [Admin\DashboardController::class, 'queues']);

            Route::get('registrations', [Admin\RegistrationController::class, 'index']);
            Route::get('registrations/{id}', [Admin\RegistrationController::class, 'show']);
            Route::get('registrations/{id}/document', [Admin\RegistrationController::class, 'document']);
            Route::post('registrations/{id}/approve', [Admin\RegistrationController::class, 'approve']);
            Route::delete('registrations/{id}', [Admin\RegistrationController::class, 'destroy']);

            Route::get('customers', [Admin\CustomerController::class, 'index']);
            Route::get('customers/{id}', [Admin\CustomerController::class, 'show']);
            Route::patch('customers/{id}/status', [Admin\CustomerController::class, 'updateStatus']);
            Route::post('customers/{id}/unlock-pin', [Admin\CustomerController::class, 'unlockPin']);
            Route::post('customers/{id}/revoke-sessions', [Admin\CustomerController::class, 'revokeSessions']);
            Route::post('customers/{id}/accounts', [Admin\CustomerController::class, 'openAccount']);

            Route::get('accounts', [Admin\AccountController::class, 'index']);
            Route::post('accounts/{id}/freeze', [Admin\AccountController::class, 'freeze']);
            Route::post('accounts/{id}/unfreeze', [Admin\AccountController::class, 'unfreeze']);
            Route::post('accounts/{id}/close', [Admin\AccountController::class, 'close']);
            Route::post('accounts/{id}/deposit', [Admin\AccountController::class, 'deposit']);

            Route::get('transactions', [Admin\TransactionController::class, 'index']);
            Route::get('transactions/{id}', [Admin\TransactionController::class, 'show']);
            Route::get('transactions/{id}/document', [Admin\TransactionController::class, 'document']);
            Route::post('transactions/{id}/approve', [Admin\TransactionController::class, 'approve']);
            Route::post('transactions/{id}/reject', [Admin\TransactionController::class, 'reject']);
            Route::post('transactions/{id}/cancel', [Admin\TransactionController::class, 'cancel']);
            Route::post('transactions/{id}/reverse', [Admin\TransactionController::class, 'reverse']);

            Route::get('cards', [Admin\CardController::class, 'index']);
            Route::post('cards', [Admin\CardController::class, 'store']);
            Route::post('cards/{id}/approve', [Admin\CardController::class, 'approve']);
            Route::post('cards/{id}/reject', [Admin\CardController::class, 'reject']);
            Route::post('cards/{id}/block', [Admin\CardController::class, 'block']);

            Route::get('payees', [Admin\PayeeController::class, 'index']);
            Route::post('payees/{id}/approve', [Admin\PayeeController::class, 'approve']);
            Route::post('payees/{id}/reject', [Admin\PayeeController::class, 'reject']);

            Route::get('fees', [Admin\ConfigController::class, 'fees']);
            Route::put('fees/{type}', [Admin\ConfigController::class, 'updateFee']);
            Route::get('settings', [Admin\ConfigController::class, 'settings']);
            Route::patch('settings', [Admin\ConfigController::class, 'updateSettings']);

            Route::get('tickets', [Admin\SupportController::class, 'tickets']);
            Route::get('tickets/{id}', [Admin\SupportController::class, 'ticket']);
            Route::patch('tickets/{id}', [Admin\SupportController::class, 'updateTicket']);
            Route::post('tickets/{id}/messages', [Admin\SupportController::class, 'replyTicket']);
            Route::post('tickets/{id}/close', [Admin\SupportController::class, 'closeTicket']);
            Route::get('tickets/{id}/messages/{message}/attachment', [Admin\SupportController::class, 'ticketAttachment'])->whereNumber('message');

            Route::get('announcements', [Admin\SupportController::class, 'announcements']);
            Route::post('announcements', [Admin\SupportController::class, 'announce']);
            Route::delete('announcements/{id}', [Admin\SupportController::class, 'deleteAnnouncement']);

            Route::get('messages', [Admin\SupportController::class, 'messages']);
            Route::post('messages/{id}/read', [Admin\SupportController::class, 'readMessage']);
            Route::delete('messages/{id}', [Admin\SupportController::class, 'deleteMessage']);

            Route::get('audit-logs', Admin\AuditLogController::class);
        });
    });
});
