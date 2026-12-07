<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

/**
 * Admin-editable business settings. Read on almost every payment, written rarely,
 * so the whole table is cached as one entry and the cache is dropped on write.
 */
class SettingsService
{
    private const CACHE_KEY = 'banktech.settings';

    public function get(string $key): mixed
    {
        return $this->all()[$key] ?? null;
    }

    public function int(string $key): int
    {
        return (int) $this->get($key);
    }

    public function bool(string $key): bool
    {
        return (bool) $this->get($key);
    }

    /** Stored values over config defaults. */
    public function all(): array
    {
        $stored = Cache::rememberForever(self::CACHE_KEY, fn () => Setting::query()->pluck('value', 'key')->all());

        return array_merge(config('banktech.settings'), $stored);
    }

    public function set(array $values, ?string $actorId): void
    {
        foreach ($values as $key => $value) {
            Setting::query()->updateOrCreate(['key' => $key], ['value' => $value, 'updated_by' => $actorId]);
        }

        Cache::forget(self::CACHE_KEY);
    }
}
