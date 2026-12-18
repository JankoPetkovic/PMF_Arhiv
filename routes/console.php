<?php

use Illuminate\Foundation\Inspiring;
use App\Models\Poseta;
use App\Services\IspitniRok;
use App\Mail\KalendarIstice;
use App\Models\Korisnik;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Svake noći briše posete starije od godinu dana. Na serveru mora da radi cron:
// * * * * * cd /putanja/do/sajta && php artisan schedule:run >> /dev/null 2>&1
Schedule::command('model:prune', ['--model' => [Poseta::class]])->dailyAt('03:30');

// Termini ispita sa sajta PMF-a za aktuelni rok (kartica na početnoj, ispiti na stranici smera).
// Kad preuzimanje ne uspe više puta zaredom, adminima ide mejl (IspitniRok::prijaviProbleme).
Artisan::command('rokovi:osvezi {--datum= : "danas" za testiranje, Y-m-d} {--odmah : problem prijavi adminima odmah, bez čekanja}', function () {
    $stat = IspitniRok::osvezi($this->option('datum'));
    foreach ($stat['greske'] as $greska) {
        $this->warn($greska);
    }
    $this->info("Preuzeto stranica: {$stat['stranica']}, ispita: {$stat['ispita']}.");
    if ($poslato = IspitniRok::prijaviProbleme($stat, $this->option('datum'), $this->option('odmah'))) {
        $this->warn("Problem sa preuzimanjem prijavljen adminima: {$poslato}.");
    }
    return $stat['greske'] ? 1 : 0;
})->purpose('Preuzima raspored ispita aktuelnog roka sa sajta PMF-a');

Schedule::command('rokovi:osvezi')->everySixHours()->withoutOverlapping();

// Mejl adminima kad akademski kalendar ističe (vidi config/ispitni_rokovi.php: podsetnik_dana),
// pa ponovo na svakih `podsetnik_ponovo` dana dok se na /admin/kalendar ne unese novi.
Artisan::command('rokovi:podsetnik {--datum= : "danas" za testiranje, Y-m-d} {--odmah : pošalji i ako je podsetnik nedavno poslat}', function () {
    $poslednjiDan = IspitniRok::kalendarIstice($this->option('datum'));
    if (!$poslednjiDan) {
        $this->info('Kalendar ne ističe uskoro.');
        return 0;
    }
    $dana = config('ispitni_rokovi.podsetnik_ponovo');
    if (!$this->option('odmah') && !Cache::add('kalendar-podsetnik:' . $poslednjiDan, true, now()->addDays($dana))) {
        $this->info("Podsetnik je već poslat u poslednjih {$dana} dana.");
        return 0;
    }
    $admini = Korisnik::whereNull('datum_brisanja_naloga')
        ->whereHas('tipUloge', fn ($upit) => $upit->where('naziv', 'Admin'))
        ->pluck('email');
    foreach ($admini as $email) {
        Mail::to($email)->send(new KalendarIstice($poslednjiDan, url('/admin/kalendar')));
    }
    $this->info("Kalendar ističe {$poslednjiDan}; podsetnik poslat adminima: {$admini->count()}.");
    return 0;
})->purpose('Šalje adminima podsetnik da unesu novi akademski kalendar');

Schedule::command('rokovi:podsetnik')->dailyAt('09:17');
