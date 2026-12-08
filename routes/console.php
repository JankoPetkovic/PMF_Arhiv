<?php

use Illuminate\Foundation\Inspiring;
use App\Models\Poseta;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Svake noći briše posete starije od godinu dana. Na serveru mora da radi cron:
// * * * * * cd /putanja/do/sajta && php artisan schedule:run >> /dev/null 2>&1
Schedule::command('model:prune', ['--model' => [Poseta::class]])->dailyAt('03:30');
