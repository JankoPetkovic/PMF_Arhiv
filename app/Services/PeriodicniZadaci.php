<?php

namespace App\Services;

use App\Models\Poseta;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;

/**
 * Periodični zadaci sajta. Hosting nema pravi cron, samo poziv URL-a na nekoliko minuta (/cron/{kljuc}),
 * pa ne može da se osloni na Laravel scheduler, koji zadatak pokreće samo u tačno zakazanom minutu.
 * Ovde svaki poziv sam proveri šta je na redu:
 *  - brisanje starih poseta: jednom dnevno;
 *  - podsetnik za akademski kalendar: jednom dnevno, posle 9 časova;
 *  - raspored ispita: deo po deo, najviše ~20 s po pozivu (IspitniRok::osvezi sa ograničenjem).
 */
class PeriodicniZadaci
{
    /** Koliko sekundi jedan poziv sme da troši na preuzimanje rasporeda (plus najviše jedna spora stranica). */
    private const SEKUNDI_ZA_RASPORED = 20;

    /** @return list<string> šta je urađeno, za odgovor URL-a i ispis komande */
    public function pokreni(): array
    {
        // Ako je prethodni poziv još u toku (spor sajt fakulteta), ovaj ne radi ništa.
        $brava = Cache::lock('periodicni-zadaci', 300);
        if (!$brava->get()) {
            return ['Prethodni poziv je još u toku.'];
        }

        try {
            $uradjeno = [];
            $danas = now()->toDateString();

            if (Cache::add("periodicni-zadaci:posete:$danas", true, now()->addDays(2))) {
                Artisan::call('model:prune', ['--model' => [Poseta::class]]);
                $uradjeno[] = 'Obrisane stare posete.';
            }

            if (now()->hour >= 9 && Cache::add("periodicni-zadaci:podsetnik:$danas", true, now()->addDays(2))) {
                Artisan::call('rokovi:podsetnik');
                $uradjeno[] = trim(Artisan::output());
            }

            $stat = IspitniRok::osvezi(null, self::SEKUNDI_ZA_RASPORED);
            if ($stat['obradjeno'] > 0) {
                $uradjeno[] = "Raspored ispita: preuzeto stranica u ovom pozivu: {$stat['obradjeno']}"
                    . ($stat['zavrsen'] ? " (prolaz završen: {$stat['stranica']}/{$stat['programa']} uspešno, ispita: {$stat['ispita']})." : ', nastavlja se u sledećem pozivu.');
                // Problemi se procenjuju tek kad se prođe kroz sve programe, jednom po prolazu.
                if ($stat['zavrsen'] && ($poslato = IspitniRok::prijaviProbleme($stat))) {
                    $uradjeno[] = "Problem sa preuzimanjem prijavljen adminima: $poslato.";
                }
            }

            return $uradjeno ?: ['Ništa nije na redu.'];
        } finally {
            $brava->release();
        }
    }
}
