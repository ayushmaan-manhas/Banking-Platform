<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeeRule extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'flat_minor' => 'integer',
            'percent_bp' => 'integer',
            'min_minor' => 'integer',
            'max_minor' => 'integer',
        ];
    }
}
