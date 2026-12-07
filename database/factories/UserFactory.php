<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    protected static ?string $pin;

    public function definition(): array
    {
        return [
            'role' => User::ROLE_CUSTOMER,
            'status' => User::STATUS_ACTIVE,
            'type' => 'individual',
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => '+4915'.fake()->numerify('#########'),
            'date_of_birth' => fake()->dateTimeBetween('-70 years', '-19 years')->format('Y-m-d'),
            'nationality' => 'DE',
            'street' => fake()->streetAddress(),
            'postal_code' => fake()->postcode(),
            'city' => fake()->city(),
            'country' => 'DE',
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('Password#2026'),
        ];
    }

    public function admin(): static
    {
        return $this->state(fn () => ['role' => User::ROLE_ADMIN]);
    }

    public function suspended(): static
    {
        return $this->state(fn () => ['status' => User::STATUS_SUSPENDED]);
    }

    /** Transaction PIN 482915. */
    public function withPin(): static
    {
        return $this->state(fn () => [
            'pin_hash' => static::$pin ??= Hash::make('482915'),
            'pin_set_at' => now(),
        ]);
    }
}
