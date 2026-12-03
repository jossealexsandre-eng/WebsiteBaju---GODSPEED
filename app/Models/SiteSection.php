<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSection extends Model
{
    protected $fillable = [
        'key',
        'title',
        'subtitle',
        'body',
        'image_url',
        'mobile_image_url',
        'cta_label',
        'cta_url',
        'meta_json',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'meta_json' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
