<?php

namespace App\Services;

use DOMDocument;
use DOMXPath;
use RuntimeException;

/**
 * Stranica rasporeda ispita sa sajta PMF Niš: preuzimanje i čitanje tabele ispita.
 */
final class RasporedIspita
{
    /** Samo za testove: umesto sajta fakulteta, fn (string $url): string (ili baci izuzetak). */
    public static ?\Closure $zamena = null;

    /** $godina je početna godina školske godine (idsg na sajtu). */
    public static function adresa(int $idsm, int $idm, int $idir, int $godina): string
    {
        return sprintf(config('ispitni_rokovi.url'), $idsm, $idm, $idir, $godina);
    }

    /** Sajt fakulteta zna da odgovara i 20-25 s, pa je čekanje dugo i podrazumevano ima ponovni pokušaj. */
    public static function preuzmi(string $url, int $timeout = 60, int $pokusaja = 2): string
    {
        if (self::$zamena) {
            return (self::$zamena)($url);
        }
        $ctx = stream_context_create(['http' => ['timeout' => $timeout, 'header' => "User-Agent: Mozilla/5.0\r\n"]]);
        for ($pokusaj = 1; $pokusaj <= $pokusaja; $pokusaj++) {
            $html = @file_get_contents($url, false, $ctx);
            if ($html !== false) {
                return $html;
            }
            if ($pokusaj < $pokusaja) {
                sleep(5);
            }
        }
        throw new RuntimeException("Ne mogu da učitam $url");
    }

    /** Ispiti sortirani po prvom terminu (pismeni, pa usmeni). */
    public static function poDatumu(array $ispiti): array
    {
        usort($ispiti, fn ($a, $b) => strcmp($a['pismeni'] ?? $a['usmeni'] ?? '9', $b['pismeni'] ?? $b['usmeni'] ?? '9'));
        return $ispiti;
    }

    /** "02.02.2027. u 09:00h" -> "2027-02-02T09:00" (ili samo datum, ili null) */
    public static function datum(string $s): ?string
    {
        if (!preg_match('/(\d{1,2})\.(\d{1,2})\.(\d{4})/', $s, $d)) {
            return null;
        }
        $iso = sprintf('%04d-%02d-%02d', $d[3], $d[2], $d[1]);
        return preg_match('/(\d{1,2}):(\d{2})/', $s, $t) ? sprintf('%sT%02d:%s', $iso, $t[1], $t[2]) : $iso;
    }

    public static function cisti(string $s): string
    {
        return trim(preg_replace('/\s+/u', ' ', $s));
    }

    /** @return list<array{sifra: string, predmet: string, pismeni: ?string, usmeni: ?string, ispitivaci: list<string>}> */
    public static function parsiraj(string $html): array
    {
        $dom = new DOMDocument();
        libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="UTF-8">' . $html);
        $xp = new DOMXPath($dom);

        $table = $xp->query('//main//table')->item(0);
        if (!$table) {
            return [];
        }

        // Kolone po zaglavlju, sa podrazumevanim redosledom kao rezerva.
        $kol = ['sifra' => 0, 'predmet' => 1, 'pismeni' => 2, 'usmeni' => 3, 'ispitivaci' => 4];
        foreach ($xp->query('.//th', $table) as $i => $th) {
            $t = mb_strtolower(self::cisti($th->textContent));
            foreach (['šifra' => 'sifra', 'predmet' => 'predmet', 'pismeni' => 'pismeni', 'usmeni' => 'usmeni', 'ispitiva' => 'ispitivaci'] as $k => $v) {
                if (str_starts_with($t, $k)) {
                    $kol[$v] = $i;
                }
            }
        }

        $ispiti = [];
        foreach ($xp->query('.//tr[td]', $table) as $tr) {
            $td = $xp->query('./td', $tr);
            $c  = fn ($k) => $td->item($kol[$k]);
            if (!$c('sifra') || !$c('predmet')) {
                continue;
            }
            $isp = [];
            if ($cell = $c('ispitivaci')) {
                foreach ($xp->query('.//a', $cell) as $a) {
                    $isp[] = self::cisti($a->textContent);
                }
                if (!$isp && self::cisti($cell->textContent) !== '') {
                    $isp[] = self::cisti($cell->textContent);
                }
            }
            $ispiti[] = [
                'sifra'      => self::cisti($c('sifra')->textContent),
                'predmet'    => self::cisti($c('predmet')->textContent),
                'pismeni'    => $c('pismeni') ? self::datum($c('pismeni')->textContent) : null,
                'usmeni'     => $c('usmeni') ? self::datum($c('usmeni')->textContent) : null,
                'ispitivaci' => $isp,
            ];
        }
        return self::poDatumu($ispiti);
    }
}
