<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\FeeRule;
use Illuminate\Database\Seeder;

/** What the bank needs to operate at all: system accounts and the fee table. */
class CoreSeeder extends Seeder
{
    public function run(): void
    {
        foreach (config('banktech.system_accounts') as $code => $name) {
            $account = Account::query()->firstOrNew(['system_code' => $code]);
            $account->forceFill([
                'kind' => Account::KIND_SYSTEM,
                'name' => $name,
                'currency' => 'EUR',
                'status' => Account::STATUS_ACTIVE,
            ])->save();
        }

        foreach (config('banktech.fees') as $type => $rule) {
            FeeRule::query()->updateOrCreate(['transaction_type' => $type], $rule);
        }
    }
}
