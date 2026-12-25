<?php

namespace App\Services;

use App\Mail\PreuzimanjeNijeUspelo;
use App\Models\IspitniKalendar;
use App\Models\Korisnik;
use App\Models\Smer;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

/**
 * Ispitni rokovi za stranice sajta.
 *
 * Aktuelni rok (u toku ili sledeći), prijava i trajanje roka dolaze iz akademskog kalendara (tabela ispitni_kalendar, admin ga
 * unosi na /admin/kalendar) i zavise od nivoa studija i godine predmeta. Termine ispita komanda `rokovi:osvezi` preuzima sa sajta PMF-a i
 * čuva u storage/app/private; stranice čitaju samo taj fajl i nikad ne čekaju sajt fakulteta.
 */
class IspitniRok
{
    private const NIVO_OAS = 1;

    /** Za koga važi grupa kalendara (kartica na početnoj, forma kalendara). */
    public const OPIS_GRUPE = [
        'prva_oas' => 'osnovne studije, 1. godina',
        'prva_mas' => 'master i doktorske studije, 1. godina',
        'starije'  => 'osnovne 2. i 3., master 2. i doktorske 2. i 3. godina',
    ];

    private ?array $rasporedi = null;

    private static ?array $rokovi = null;

    /** Rokovi svih upisanih kalendara, redom po početku prijave; svaki zna svoju školsku godinu. */
    public static function rokovi(): array
    {
        if (self::$rokovi === null) {
            $rokovi = [];
            foreach (IspitniKalendar::orderBy('skolska_godina')->get() as $kalendar) {
                foreach ($kalendar->rokovi as $rok) {
                    $rokovi[] = $rok + ['godina' => $kalendar->skolska_godina];
                }
            }
            usort($rokovi, fn ($a, $b) => $a['prijava'][0] <=> $b['prijava'][0]);
            self::$rokovi = $rokovi;
        }
        return self::$rokovi;
    }

    /** Posle izmene kalendara u istom zahtevu. */
    public static function zaboraviRokove(): void
    {
        self::$rokovi = null;
    }

    /** Ključ roka u preuzetim rasporedima: školska godina i idir ("2026-2"). */
    private static function kljucRoka(array $rok): string
    {
        return $rok['godina'] . '-' . $rok['idir'];
    }

    /** Grupa kalendara za predmet: prva godina osnovnih, prva godina mastera i doktorskih, ili starije godine. */
    public static function grupa(int $nivoStudijaId, int $godina): string
    {
        if ($godina >= 2) {
            return 'starije';
        }
        return $nivoStudijaId === self::NIVO_OAS ? 'prva_oas' : 'prva_mas';
    }

    /**
     * Aktuelni rok: onaj koji je u toku, a kad nijedan nije, sledeći. Isti je za sve godine studija;
     * rok traje dok se ne završi i poslednjoj grupi koja ga ima. Null kad je kalendar istekao.
     */
    public static function aktuelni(?string $danas = null): ?array
    {
        $danas ??= now()->toDateString();
        foreach (self::rokovi() as $rok) {
            $kraj = max(array_column($rok['trajanje'], 1));
            if ($kraj >= $danas) {
                $pocetak = min(array_column($rok['trajanje'], 0));
                return [
                    'naziv' => $rok['naziv'],
                    'idir' => $rok['idir'],
                    'godina' => $rok['godina'],
                    'kljuc' => self::kljucRoka($rok),
                    'prijava' => ['od' => $rok['prijava'][0], 'do' => $rok['prijava'][1], 'u_toku' => $danas >= $rok['prijava'][0] && $danas <= $rok['prijava'][1]],
                    'trajanje' => ['od' => $pocetak, 'do' => $kraj],
                    // Trajanje po grupi; grupe kojih nema ne polažu u ovom roku (decembarski: samo starije godine).
                    'grupe' => array_map(fn ($t) => ['od' => $t[0], 'do' => $t[1]], $rok['trajanje']),
                ];
            }
        }
        return null;
    }

    /** Aktuelni rok za grupu, sa trajanjem te grupe; null kad grupa u njemu nema ispite. */
    public static function sledeci(string $grupa, ?string $danas = null): ?array
    {
        $rok = self::aktuelni($danas);
        if (!$rok || !isset($rok['grupe'][$grupa])) {
            return null;
        }
        $rok['trajanje'] = $rok['grupe'][$grupa];
        unset($rok['grupe']);
        return $rok;
    }

    /**
     * Preuzme sa sajta PMF-a raspored aktuelnog roka i sačuva ga. Stranica koja ne može da se učita zadržava
     * ranije preuzete ispite i pamti grešku.
     *
     * Bez $sekundi preuzima sve programe odjednom (komanda, 5-10 minuta). Sa $sekundi preuzima samo zastarele
     * programe (starije od `osvezi_sati`, ili neuspele pre više od `ponovi_minuta`) dok ne potroši to vreme:
     * cron preko URL-a se tako u nekoliko poziva provuče kroz sve programe, a nijedan poziv ne traje dugo.
     *
     * @return array{stranica: int, ispita: int, greske: list<string>, programa: int, rok: ?array, obradjeno: int, zavrsen: bool}
     */
    public static function osvezi(?string $danas = null, ?int $sekundi = null): array
    {
        $podesavanja = config('ispitni_rokovi');
        $rok = self::aktuelni($danas);
        $programi = $rok ? $podesavanja['programi'] : [];
        $stari = self::procitajFajl();
        $kljuc = $rok['kljuc'] ?? null;
        // Rasporedi ranijih rokova se više ne prikazuju, pa se ne čuvaju.
        $rasporedi = $kljuc ? [$kljuc => $stari['rasporedi'][$kljuc] ?? []] : [];
        // Fajl iz vremena pre beleženja po programu: svaki program dobija vreme celog fajla. Mora se upisati
        // uz program, jer se `provereno` menja pri svakom čuvanju.
        foreach ($kljuc ? $rasporedi[$kljuc] : [] as $smerId => $unos) {
            $rasporedi[$kljuc][$smerId]['pokusano'] ??= $stari['provereno'] ?? null;
        }

        $zastareo = function (?array $unos) use ($podesavanja, $sekundi): bool {
            if ($sekundi === null) {
                return true;
            }
            $pokusano = $unos['pokusano'] ?? null;
            if (!$pokusano) {
                return true;
            }
            $granica = !empty($unos['greska'])
                ? now()->subMinutes($podesavanja['ponovi_minuta'])
                : now()->subHours($podesavanja['osvezi_sati']);
            return Carbon::parse($pokusano)->lte($granica);
        };

        $redosled = array_keys(array_filter($programi, fn ($_, $smerId) => $zastareo($rasporedi[$kljuc][$smerId] ?? null), ARRAY_FILTER_USE_BOTH));
        usort($redosled, fn ($a, $b) => ($rasporedi[$kljuc][$a]['pokusano'] ?? '') <=> ($rasporedi[$kljuc][$b]['pokusano'] ?? ''));

        $pocetak = now();
        $obradjeno = 0;
        foreach ($redosled as $smerId) {
            if ($sekundi !== null && $obradjeno > 0 && $pocetak->diffInSeconds(now()) >= $sekundi) {
                break;
            }
            [$idsm, $idm] = $programi[$smerId];
            $izvor = RasporedIspita::adresa($idsm, $idm, $rok['idir'], $rok['godina']);
            $sada = now()->toIso8601String();
            try {
                // U delovima (web zahtev) bez dugog čekanja i ponavljanja: neuspeli program dolazi ponovo na red.
                $html = $sekundi === null ? RasporedIspita::preuzmi($izvor) : RasporedIspita::preuzmi($izvor, 25, 1);
                $rasporedi[$kljuc][$smerId] = ['izvor' => $izvor, 'ispiti' => RasporedIspita::parsiraj($html), 'pokusano' => $sada, 'greska' => null];
            } catch (\Throwable $e) {
                $rasporedi[$kljuc][$smerId] = [
                    'izvor' => $rasporedi[$kljuc][$smerId]['izvor'] ?? $izvor,
                    'ispiti' => $rasporedi[$kljuc][$smerId]['ispiti'] ?? [],
                    'pokusano' => $sada,
                    'greska' => $e->getMessage(),
                ];
            }
            $obradjeno++;
            // Posle svakog programa, da prekinut zahtev ne izgubi ono što je već preuzeto.
            self::sacuvaj($rasporedi);
            usleep(200_000); // da ne opterećujemo sajt fakulteta
        }
        if (!$obradjeno) {
            self::sacuvaj($rasporedi);
        }

        $stanje = $kljuc ? array_intersect_key($rasporedi[$kljuc], $programi) : [];
        $greske = array_values(array_filter(array_column($stanje, 'greska')));
        return [
            'stranica' => count($stanje) - count($greske),
            'ispita' => array_sum(array_map(fn ($u) => count($u['ispiti']), $stanje)),
            'greske' => $greske,
            'programa' => count($programi),
            'rok' => $rok,
            'obradjeno' => $obradjeno,
            'zavrsen' => !array_filter($programi, fn ($_, $smerId) => $zastareo($rasporedi[$kljuc][$smerId] ?? null), ARRAY_FILTER_USE_BOTH)
                || $sekundi === null,
        ];
    }

    private static function sacuvaj(array $rasporedi): void
    {
        Storage::disk('local')->put(config('ispitni_rokovi.fajl'), json_encode([
            'provereno' => now()->toIso8601String(),
            'rasporedi' => $rasporedi,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }

    /**
     * Šta nije u redu posle preuzimanja: stranice koje nisu učitane, ili nijedan ispit na sajtu kad rok samo
     * što nije počeo (tada je raspored sigurno objavljen, pa je verovatno promenjen izgled stranice).
     *
     * @return list<string>
     */
    public static function problemiPreuzimanja(array $stat, ?string $danas = null): array
    {
        $problemi = [];
        if ($stat['greske']) {
            $problemi[] = 'Nije učitano ' . count($stat['greske']) . " od {$stat['programa']} stranica rasporeda.";
        }
        $rok = $stat['rok'];
        if ($rok && $stat['stranica'] > 0 && $stat['ispita'] === 0) {
            $doPocetka = Carbon::parse($danas ?? now()->toDateString())->diffInDays($rok['trajanje']['od'], false);
            if ($doPocetka <= config('ispitni_rokovi.bez_ispita_dana')) {
                $problemi[] = "Stranice su učitane, ali ni na jednoj nije pronađen nijedan ispit, a {$rok['naziv']} rok "
                    . ($doPocetka > 0 ? "počinje za {$doPocetka} dana" : 'je u toku')
                    . '. Moguće je da je promenjen izgled stranice rasporeda na sajtu PMF-a.';
            }
        }
        return $problemi;
    }

    /**
     * Mejl adminima kad preuzimanje ne uspe. Sajt fakulteta zna da ne odgovori na trenutak, pa mejl ide tek
     * kad problem traje `prijava_posle` preuzimanja zaredom, i najviše jednom dnevno. Uspešno preuzimanje
     * briše brojač. Vraća broj admina kojima je poslato.
     */
    public static function prijaviProbleme(array $stat, ?string $danas = null, bool $odmah = false): int
    {
        $problemi = self::problemiPreuzimanja($stat, $danas);
        if (!$problemi) {
            Cache::forget('rokovi-osvezi:zaredom');
            return 0;
        }
        $zaredom = Cache::increment('rokovi-osvezi:zaredom');
        if (!$odmah && ($zaredom < config('ispitni_rokovi.prijava_posle') || !Cache::add('rokovi-osvezi:prijavljeno', true, now()->addDay()))) {
            return 0;
        }
        $admini = Korisnik::whereNull('datum_brisanja_naloga')
            ->whereHas('tipUloge', fn ($upit) => $upit->where('naziv', 'Admin'))
            ->pluck('email');
        foreach ($admini as $email) {
            Mail::to($email)->send(new PreuzimanjeNijeUspelo($problemi, array_slice($stat['greske'], 0, 10), $stat['rok']['naziv'] ?? ''));
        }
        return $admini->count();
    }

    /**
     * Kartica na početnoj: aktuelni rok. Kad ga grupe imaju u različitim periodima (januarsko-februarski),
     * ima više trajanja, svako sa svojim grupama. Uz rok ide i PDF kalendara, ako postoji.
     */
    public function zaPocetnu(): ?array
    {
        $rok = self::aktuelni();
        if (!$rok) {
            return null;
        }
        $trajanja = [];
        foreach ($rok['grupe'] as $grupa => $t) {
            $trajanja[$t['od'] . '|' . $t['do']] ??= $t + ['za' => []];
            $trajanja[$t['od'] . '|' . $t['do']]['za'][] = self::OPIS_GRUPE[$grupa];
        }
        ksort($trajanja);
        $pdf = IspitniKalendar::where('skolska_godina', $rok['godina'])->value('pdf');

        return [
            'rok' => $rok['naziv'],
            'prijava' => $rok['prijava'],
            'trajanje' => $rok['trajanje'],
            'trajanja' => array_values($trajanja),
            'kalendar' => $pdf ? '/kalendari/' . $pdf : null,
        ];
    }

    /**
     * Stranica smera: aktuelni rok i termin ispita za svaki predmet. Ispit se traži u rasporedu roka bez
     * obzira na godinu predmeta: rok koji studenti 1. godine nemaju (decembarski) stariji studenti koriste i
     * za zaostale predmete 1. godine. Ispit sa sajta se vezuje za predmet po nazivu.
     *
     * @return array{ima_raspored: bool, sekcije: list<array>, predmeti: array<int, array>}|null
     */
    public function zaSmer(Smer $smer): ?array
    {
        $rok = self::aktuelni();
        if (!$rok) {
            return null;
        }
        $raspored = $this->raspored($rok['kljuc'], $smer->smer_id);
        $poNazivu = $raspored ? $this->poNazivu($raspored) : [];

        // Trajanje za studente ovog smera: prva godina (osnovne ili master/doktorske) i starije godine.
        $prva = self::grupa($smer->nivo_studija_id, 1);
        $trajanja = array_intersect_key($rok['grupe'], [$prva => true, 'starije' => true]) ?: $rok['grupe'];
        $napomene = [];
        if (!isset($rok['grupe'][$prva])) {
            $napomene[] = 'Ovaj rok nemaju studenti 1. godine.';
        } elseif (isset($rok['grupe']['starije']) && $rok['grupe'][$prva] !== $rok['grupe']['starije']) {
            $napomene[] = 'Za studente 1. godine rok traje ' . self::opseg($rok['grupe'][$prva]) . ', za ostale '
                . self::opseg($rok['grupe']['starije']) . '.';
        }

        $predmeti = [];
        foreach ($smer->predmeti as $predmet) {
            $predmeti[$predmet->predmet_id] = [
                'naziv' => $predmet->naziv,
                'sekcija' => $rok['kljuc'],
                'ispit' => $raspored ? self::pronadji($poNazivu, self::kljuc($predmet->naziv)) : null,
            ];
        }

        return [
            'ima_raspored' => isset(config('ispitni_rokovi.programi')[$smer->smer_id]),
            'sekcije' => [[
                'kljuc' => $rok['kljuc'],
                'rok' => $rok['naziv'],
                'skolska_godina' => sprintf('%d-%02d', $rok['godina'], ($rok['godina'] + 1) % 100),
                'prijava' => $rok['prijava'],
                'trajanje' => [
                    'od' => min(array_column($trajanja, 'od')),
                    'do' => max(array_column($trajanja, 'do')),
                ],
                'napomene' => $napomene,
                // Sajt objavi raspored kad se rok približi; do tada je tabela prazna.
                'objavljen' => $raspored !== null && count($raspored['ispiti']) > 0,
                'izvor' => $raspored['izvor'] ?? null,
            ]],
            'predmeti' => $predmeti,
        ];
    }

    /** ['od' => '2027-02-01', 'do' => '2027-02-14'] -> "1. 2. – 14. 2." */
    private static function opseg(array $t): string
    {
        $d = fn ($datum) => (int) substr($datum, 8, 2) . '. ' . (int) substr($datum, 5, 2) . '.';
        return $d($t['od']) . ' – ' . $d($t['do']);
    }

    /** [2, 3] -> "2. i 3. godina", [1] -> "1. godina" */
    public static function opisGodina(array $godine): string
    {
        $g = array_map(fn ($x) => "$x.", $godine);
        $poslednja = array_pop($g);
        return ($g ? implode(', ', $g) . ' i ' : '') . $poslednja . ' godina';
    }

    /**
     * Ispit za ključ predmeta: tačno poklapanje, a kad ga nema, naziv koji se razlikuje za jedno ili dva slova
     * (greške u kucanju: "Dizaj i analiza algoritama"). Samo za duže nazive i samo kad su brojevi isti,
     * da se "Matematika 1" ne veže za "Matematika 2". Ako su dva naziva podjednako bliska, nema poklapanja.
     */
    public static function pronadji(array $poKljucu, string $kljuc): ?array
    {
        if (isset($poKljucu[$kljuc])) {
            return $poKljucu[$kljuc];
        }
        if (strlen($kljuc) < 12) {
            return null;
        }
        $brojevi = preg_replace('/\D+/', '', $kljuc);
        $najblizi = null;
        $najmanje = 3;
        $nereseno = false;
        foreach ($poKljucu as $k => $ispit) {
            if (preg_replace('/\D+/', '', (string) $k) !== $brojevi) {
                continue;
            }
            $razlika = levenshtein($kljuc, (string) $k);
            if ($razlika < $najmanje) {
                [$najblizi, $najmanje, $nereseno] = [$ispit, $razlika, false];
            } elseif ($razlika === $najmanje) {
                $nereseno = true;
            }
        }
        return $nereseno ? null : $najblizi;
    }

    /**
     * Naziv za poređenje: bez velikih slova, kvačica, ćirilice i znakova.
     * "Računarska grafika 2", "Racunarska grafika 2" i "Рачунарска графика 2" daju isto, kao i
     * "Engleski jezik II" i "Engleski jezik 2" (rimski broj na kraju) i "Web" i "Veb".
     */
    public static function kljuc(string $naziv): string
    {
        static $slova = [
            'а' => 'a', 'б' => 'b', 'в' => 'v', 'г' => 'g', 'д' => 'd', 'ђ' => 'dj', 'е' => 'e', 'ж' => 'z',
            'з' => 'z', 'и' => 'i', 'ј' => 'j', 'к' => 'k', 'л' => 'l', 'љ' => 'lj', 'м' => 'm', 'н' => 'n',
            'њ' => 'nj', 'о' => 'o', 'п' => 'p', 'р' => 'r', 'с' => 's', 'т' => 't', 'ћ' => 'c', 'у' => 'u',
            'ф' => 'f', 'х' => 'h', 'ц' => 'c', 'ч' => 'c', 'џ' => 'dz', 'ш' => 's',
            'č' => 'c', 'ć' => 'c', 'š' => 's', 'ž' => 'z', 'đ' => 'dj',
        ];
        $naziv = trim(strtr(mb_strtolower($naziv), $slova));
        // Rimski broj na kraju naziva ("... II", "... IV") u arapski.
        $naziv = preg_replace_callback('/\s(i{1,3}|iv|vi{0,3}|ix|x)$/', fn ($m) => ' ' . [
            'i' => 1, 'ii' => 2, 'iii' => 3, 'iv' => 4, 'v' => 5, 'vi' => 6, 'vii' => 7, 'viii' => 8, 'ix' => 9, 'x' => 10,
        ][$m[1]], $naziv);
        $naziv = preg_replace('/\bweb\b/', 'veb', $naziv);
        return preg_replace('/[^a-z0-9]+/', '', $naziv);
    }

    private function poNazivu(array $raspored): array
    {
        $mapa = [];
        foreach ($raspored['ispiti'] as $ispit) {
            $mapa[self::kljuc($ispit['predmet'])] ??= $ispit;
        }
        return $mapa;
    }

    private function raspored(string $kljucRoka, int $smerId): ?array
    {
        $this->rasporedi ??= self::procitajFajl()['rasporedi'] ?? [];
        return $this->rasporedi[$kljucRoka][$smerId] ?? null;
    }

    /**
     * Da li kalendar ističe: do kraja poslednjeg upisanog roka ostalo je `podsetnik_dana` dana ili manje.
     * Vraća poslednji dan poslednjeg roka (ili null kad podsetnik nije potreban).
     */
    public static function kalendarIstice(?string $danas = null): ?string
    {
        $danas ??= now()->toDateString();
        $kraj = null;
        foreach (self::rokovi() as $rok) {
            foreach ($rok['trajanje'] as [, $do]) {
                $kraj = max($kraj ?? $do, $do);
            }
        }
        $granica = now()->parse($danas)->addDays(config('ispitni_rokovi.podsetnik_dana'))->toDateString();
        return $kraj === null || $kraj <= $granica ? ($kraj ?? $danas) : null;
    }

    private static function procitajFajl(): array
    {
        $fajl = config('ispitni_rokovi.fajl');
        $json = Storage::disk('local')->exists($fajl) ? json_decode(Storage::disk('local')->get($fajl), true) : null;
        return is_array($json) ? $json : [];
    }
}
