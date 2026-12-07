<?php

namespace App\Jobs;

use App\Models\Announcement;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

/**
 * Fan-out-on-write: copies an announcement into every active customer's
 * notifications, 500 users per bulk INSERT (one round trip per chunk instead of
 * one per user).
 *
 * Idempotent: each row's id is a UUIDv5 derived from (announcement, user), and rows
 * are written with INSERT IGNORE. If the worker dies halfway and the job is retried,
 * already-delivered users are skipped instead of getting the message twice.
 */
class DeliverAnnouncement implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public Announcement $announcement)
    {
        $this->afterCommit();
    }

    public function handle(): void
    {
        $a = $this->announcement;
        $morph = (new User)->getMorphClass();
        $now = now();
        $data = json_encode([
            'kind' => 'announcement',
            'title' => $a->title,
            'body' => $a->body,
            'level' => $a->level,
            'link' => null,
            'announcement_id' => $a->id,
        ]);

        $count = 0;

        User::query()
            ->customers()
            ->where('status', User::STATUS_ACTIVE)
            ->select('id')
            ->chunkById(500, function ($users) use ($a, $morph, $now, $data, &$count) {
                DB::table('notifications')->insertOrIgnore($users->map(fn (User $user) => [
                    'id' => Uuid::uuid5(Uuid::NAMESPACE_URL, "banktech:announcement:{$a->id}:{$user->id}")->toString(),
                    'type' => 'announcement',
                    'notifiable_type' => $morph,
                    'notifiable_id' => $user->id,
                    'data' => $data,
                    'read_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all());

                $count += $users->count();
            });

        $a->forceFill(['recipients_count' => $count, 'delivered_at' => now()])->save();
    }
}
