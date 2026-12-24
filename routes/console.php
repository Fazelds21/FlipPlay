<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('app:seed-if-empty', function () {
    if (\App\Models\User::count() === 0) {
        $this->info('Database empty, running DatabaseSeeder...');
        $this->call('db:seed', ['--force' => true]);
    } else {
        $this->info('Database already seeded, skipping.');
    }
})->purpose('Seed database only if users table is empty');
