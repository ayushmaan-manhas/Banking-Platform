<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Support\Facades\Notification;

/** In-app alert to every active admin (new application, new ticket, ...). */
final class AdminAlert
{
    public static function send(string $kind, string $title, string $body, string $link): void
    {
        $admins = User::query()->where('role', User::ROLE_ADMIN)->where('status', User::STATUS_ACTIVE)->get();

        Notification::send($admins, new SimpleNotification($kind, $title, $body, 'info', $link));
    }
}
