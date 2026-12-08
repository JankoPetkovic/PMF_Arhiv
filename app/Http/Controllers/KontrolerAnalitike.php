<?php

namespace App\Http\Controllers;

use App\Models\Komentar;
use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\OcenaMaterijala;
use App\Models\Poseta;
use App\Models\Smer;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

/**
 * Stranica /analitika: posete, preuzimanja i sadržaj sajta.
 * Vidi je samo admin (stavka u meniju); svi ostali dobijaju 404, kao da stranica ne postoji.
 */
class KontrolerAnalitike extends Controller
{
    private const PERIODI = [7, 30, 90, 365];

    private function samoAdmin(): Korisnik
    {
        /** @var Korisnik|null $korisnik */
        $korisnik = Auth::user();
        abort_unless($korisnik && $korisnik->tipUloge?->naziv === 'Admin', 404);
        return $korisnik;
    }

    /** Beleži preuzimanje (poziva ga dugme "Preuzmi" u pozadini). */
    public function preuzeto(Request $zahtev, string $id)
    {
        if (Materijal::whereKey($id)->exists()) {
            Poseta::zabelezi($zahtev, 'preuzimanje', (int) $id);
        }
        return response()->noContent();
    }

    public function index(Request $zahtev)
    {
        $this->samoAdmin();

        $dani = in_array((int) $zahtev->query('dani'), self::PERIODI, true) ? (int) $zahtev->query('dani') : 30;
        $do = now()->startOfDay();
        $od = $do->copy()->subDays($dani - 1);
        $prethodnoOd = $od->copy()->subDays($dani);
        $u = fn ($upit) => $upit->whereBetween('datum', [$od->toDateString(), $do->toDateString()]);

        // Po danima: posete, posetioci i preuzimanja, sa nulama za dane bez poseta.
        $redovi = $u(Poseta::query())
            ->select('datum', 'vrsta', DB::raw('COUNT(*) as broj'), DB::raw('COUNT(DISTINCT posetilac) as posetilaca'))
            ->groupBy('datum', 'vrsta')
            ->get();
        $poDanima = [];
        foreach (CarbonPeriod::create($od, $do) as $dan) {
            $poDanima[$dan->toDateString()] = ['datum' => $dan->toDateString(), 'posete' => 0, 'posetioci' => 0, 'preuzimanja' => 0];
        }
        foreach ($redovi as $red) {
            $kljuc = substr((string) $red->datum, 0, 10);
            if (!isset($poDanima[$kljuc])) continue;
            if ($red->vrsta === 'preuzimanje') {
                $poDanima[$kljuc]['preuzimanja'] = (int) $red->broj;
            } else {
                $poDanima[$kljuc]['posete'] = (int) $red->broj;
                $poDanima[$kljuc]['posetioci'] = (int) $red->posetilaca;
            }
        }
        $poDanima = array_values($poDanima);
        $danas = end($poDanima);

        $stranice = fn () => Poseta::where('vrsta', 'stranica');

        $prethodnePosete = $stranice()
            ->whereBetween('datum', [$prethodnoOd->toDateString(), $od->copy()->subDay()->toDateString()])
            ->count();

        // Najposećenije stranice, sa čitljivim nazivima smerova i materijala.
        $topStranice = $u($stranice())
            ->select('putanja', DB::raw('COUNT(*) as broj'))
            ->groupBy('putanja')->orderByDesc('broj')->limit(10)->get();
        $smerovi = Smer::whereIn('smer_id', $topStranice->map(fn ($s) => preg_match('#^/smerovi/(\d+)$#', $s->putanja, $p) ? (int) $p[1] : null)->filter())
            ->pluck('naziv_smera', 'smer_id');
        $materijaliStranica = Materijal::withTrashed()
            ->whereIn('materijal_id', $topStranice->map(fn ($s) => preg_match('#^/materijal/(\d+)$#', $s->putanja, $p) ? (int) $p[1] : null)->filter())
            ->pluck('naziv', 'materijal_id');
        $topStranice = $topStranice->map(fn ($s) => [
            'putanja' => $s->putanja,
            'naziv' => $this->nazivStranice($s->putanja, $smerovi, $materijaliStranica),
            'broj' => (int) $s->broj,
        ]);

        // Materijali: pregledi stranice i preuzimanja.
        $topMaterijali = $u(Poseta::query())
            ->whereNotNull('materijal_id')
            ->select('materijal_id',
                DB::raw("SUM(CASE WHEN vrsta = 'preuzimanje' THEN 1 ELSE 0 END) as preuzimanja"),
                DB::raw("SUM(CASE WHEN vrsta = 'stranica' THEN 1 ELSE 0 END) as pregledi"))
            ->groupBy('materijal_id')
            ->orderByDesc('preuzimanja')->orderByDesc('pregledi')
            ->limit(10)->get();
        $podaciMaterijala = Materijal::withTrashed()->with('predmet')
            ->whereIn('materijal_id', $topMaterijali->pluck('materijal_id'))->get()->keyBy('materijal_id');
        $topMaterijali = $topMaterijali->map(fn ($m) => [
            'materijal_id' => (int) $m->materijal_id,
            'naziv' => $podaciMaterijala[$m->materijal_id]->naziv ?? 'Obrisan materijal',
            'predmet' => $podaciMaterijala[$m->materijal_id]->predmet->naziv ?? null,
            'preuzimanja' => (int) $m->preuzimanja,
            'pregledi' => (int) $m->pregledi,
        ]);

        $izvori = $u($stranice())->whereNotNull('izvor')
            ->select('izvor', DB::raw('COUNT(*) as broj'))
            ->groupBy('izvor')->orderByDesc('broj')->limit(8)->get()
            ->map(fn ($i) => ['izvor' => $i->izvor, 'broj' => (int) $i->broj]);

        $uredjaji = $u($stranice())
            ->select('uredjaj', DB::raw('COUNT(*) as broj'))
            ->groupBy('uredjaj')->pluck('broj', 'uredjaj')->map(fn ($b) => (int) $b);

        $odVreme = $od->copy()->startOfDay();
        $akcije = fn (string $tip) => DB::table('korisnicke_akcije')
            ->join('tip_korisnicke_akcije', 'tip_korisnicke_akcije.id', '=', 'korisnicke_akcije.tip_korisnicke_akcije_id')
            ->where('tip_korisnicke_akcije.naziv', $tip)
            ->where('korisnicke_akcije.vreme_akcije', '>=', $odVreme);

        return Inertia::render('Analitika', [
            'dani' => $dani,
            'periodi' => self::PERIODI,
            'poDanima' => $poDanima,
            'ukupno' => [
                'posete' => array_sum(array_column($poDanima, 'posete')),
                // Zbir dnevnih posetilaca: isti čovek u dva dana broji se dvaput (otisak se menja svaki dan).
                'posetioci' => array_sum(array_column($poDanima, 'posetioci')),
                'preuzimanja' => array_sum(array_column($poDanima, 'preuzimanja')),
                'prethodne_posete' => $prethodnePosete,
                'prijavljenih' => $u($stranice())->whereNotNull('korisnik_id')->distinct()->count('korisnik_id'),
                'danas_posete' => $danas['posete'],
                'danas_posetioci' => $danas['posetioci'],
            ],
            'topStranice' => $topStranice,
            'topMaterijali' => $topMaterijali,
            'izvori' => $izvori,
            'uredjaji' => $uredjaji,
            'sadrzaj' => [
                'materijala' => Materijal::count(),
                'novih_materijala' => Materijal::where('datum_dodavanja', '>=', $odVreme)->count(),
                'korisnika' => Korisnik::count(),
                'verifikovanih' => Korisnik::whereNotNull('datum_verifikacije')->count(),
                'registracija' => $akcije('Kreiranje')->where('korisnicke_akcije.poruka', 'like', 'Kreiran korisnik%')->count(),
                'prijava' => $akcije('Prijavljivanje')->count(),
                'komentara' => Komentar::where('datum', '>=', $odVreme)->count(),
                'ocena' => OcenaMaterijala::where('datum', '>=', $odVreme)->count(),
            ],
        ]);
    }

    private function nazivStranice(string $putanja, $smerovi, $materijali): string
    {
        if ($putanja === '/') return 'Početna';
        if (preg_match('#^/smerovi/(\d+)$#', $putanja, $p)) return 'Smer: ' . ($smerovi[(int) $p[1]] ?? $p[1]);
        if (preg_match('#^/materijal/(\d+)$#', $putanja, $p)) return 'Materijal: ' . ($materijali[(int) $p[1]] ?? $p[1]);
        return [
            '/materijali' => 'Svi materijali',
            '/podrzi' => 'Podrži arhiv',
            '/korisnik/registracija' => 'Registracija',
        ][$putanja] ?? $putanja;
    }
}
