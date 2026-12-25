<?php

use Illuminate\Foundation\Inspiring;
use App\Services\IspitniRok;
use App\Mail\KalendarIstice;
use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\PoslatiMaterijal;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Periodični zadaci (stare posete, podsetnik za kalendar, raspored ispita deo po deo) su u
// App\Services\PeriodicniZadaci. Na hostingu ih pokreće cron sa panela koji na 5 minuta otvara
// /cron/{CRON_KLJUC iz .env}. Na serveru sa pravim cronom isto radi i:
// * * * * * cd /putanja/do/sajta && php artisan schedule:run >> /dev/null 2>&1
Artisan::command('zadaci:pokreni', function (\App\Services\PeriodicniZadaci $zadaci) {
    foreach ($zadaci->pokreni() as $red) {
        $this->line($red);
    }
})->purpose('Pokreće periodične zadatke koji su na redu (isto što i /cron/{kljuc})');

Schedule::command('zadaci:pokreni')->everyFiveMinutes();

// Termini ispita sa sajta PMF-a za aktuelni rok, svi programi odjednom (5-10 minuta; ručno preko SSH-a).
// Redovno osvežavanje ide deo po deo kroz zadaci:pokreni. Kad preuzimanje ne uspe više puta zaredom,
// adminima ide mejl (IspitniRok::prijaviProbleme).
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

// Mejl adminima kad akademski kalendar ističe (vidi config/ispitni_rokovi.php: podsetnik_dana),
// pa ponovo na svakih `podsetnik_ponovo` dana dok se na /admin/kalendar ne unese novi. Poziva se jednom
// dnevno iz zadaci:pokreni.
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

// Otisak (SHA-256) za fajlove dodate pre nego što se računao pri upisu, pa spisak duplikata. Ništa ne briše.
// Pokreće se jednom posle postavljanja; ponovno pokretanje obrađuje samo ono što je ostalo bez otiska.
Artisan::command('materijali:otisci', function () {
    $izracunato = 0;
    $bezFajla = [];

    $obradi = function ($upit, string $disk, callable $putanja, callable $oznaka) use (&$izracunato, &$bezFajla) {
        $upit->whereNull('otisak')->chunkById(100, function ($redovi) use ($disk, $putanja, $oznaka, &$izracunato, &$bezFajla) {
            foreach ($redovi as $red) {
                if (!Storage::disk($disk)->exists($putanja($red))) {
                    $bezFajla[] = $oznaka($red);
                    continue;
                }
                $red->otisak = Materijal::otisakFajla(Storage::disk($disk)->path($putanja($red)));
                $red->save();
                $izracunato++;
            }
        });
    };
    $obradi(
        Materijal::with(['predmet.smer.departman', 'predmet.smer.nivoStudija', 'podtipMaterijala.tip']),
        'public',
        fn (Materijal $m) => $m->vratiPutanju(),
        fn (Materijal $m) => "materijal {$m->materijal_id}: {$m->naziv}"
    );
    $obradi(
        PoslatiMaterijal::whereNotNull('putanja'),
        'local',
        fn (PoslatiMaterijal $p) => $p->putanja,
        fn (PoslatiMaterijal $p) => "na čekanju {$p->poslati_materijal_id}: {$p->naziv}"
    );

    $this->info("Izračunato otisaka: {$izracunato}.");
    if ($bezFajla) {
        $this->warn('U bazi postoje, ali fajla nema na disku: ' . count($bezFajla));
        foreach ($bezFajla as $red) {
            $this->line("  {$red}");
        }
    }

    $ponovljeni = Materijal::whereNotNull('otisak')->groupBy('otisak')->havingRaw('COUNT(*) > 1')->pluck('otisak')->all();
    $grupe = Materijal::saIstimSadrzajem($ponovljeni)->groupBy('otisak')->filter(fn ($grupa) => $grupa->count() > 1);
    [$istiPredmet, $razniPredmeti] = $grupe->partition(fn ($grupa) => $grupa->pluck('predmet_id')->duplicates()->isNotEmpty());

    foreach ([
        'Isti fajl više puta na istom predmetu (višak može da se obriše)' => $istiPredmet,
        'Isti fajl samo na različitim predmetima (možda namerno)' => $razniPredmeti,
    ] as $naslov => $spisak) {
        $this->newLine();
        $this->info("{$naslov}: {$spisak->count()}");
        foreach ($spisak->values() as $i => $grupa) {
            $this->line('  ' . ($i + 1) . '.');
            foreach ($grupa as $m) {
                $mesto = $m->mesto();
                $this->line("    {$mesto['naziv']} | {$mesto['smer']} / {$mesto['predmet']} / {$mesto['podtip']} / {$mesto['skolska_godina']} | " . url("/materijal/{$m->materijal_id}"));
            }
        }
    }
})->purpose('Računa otiske starih fajlova i ispisuje duplikate');
