<?php

namespace App\Http\Controllers;

use App\Exceptions\FajlVecPostoji;
use App\Mail\MaterijalObjavljen;
use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\PoslatiMaterijal;
use App\Models\Predmet;
use App\Models\TipMaterijala;
use App\Services\FajlMaterijala;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * Slanje materijala bez verifikovanog naloga i pregled poslatog. Ništa odavde nije javno
 * dok ga admin ne odobri.
 */
class KontrolerPoslatihMaterijala extends Controller
{
    /** Ukupno mesta za fajlove koji čekaju, da slanje bez naloga ne može da napuni hosting. */
    private const MAKS_UKUPNO = 1024 * 1024 * 1024;

    /** Vrste koje pregledač samo prikazuje; sve ostalo se adminu nudi kao preuzimanje. */
    private const ZA_PREGLED = ['application/pdf', 'text/plain', 'image/png', 'image/jpeg', 'image/webp'];

    private const SKOLSKA_GODINA = 'regex:/^\d{4}-\d{2}$/';

    private function admin(): Korisnik
    {
        /** @var Korisnik|null $korisnik */
        $korisnik = Auth::user();
        abort_unless($korisnik && $korisnik->tipUloge?->naziv === 'Admin', 404);
        return $korisnik;
    }

    public function posalji(Request $zahtev)
    {
        $podaci = $zahtev->validate([
            'fajl' => ['required_without:veza', ...FajlMaterijala::pravila()],
            'veza' => ['nullable', 'string', 'max:500', function (string $polje, mixed $veza, Closure $odbij) {
                $delovi = parse_url($veza);
                if (($delovi['scheme'] ?? '') !== 'https' || !in_array($delovi['host'] ?? '', ['drive.google.com', 'docs.google.com'], true)) {
                    $odbij('Nalepi link ka Google Drive folderu (počinje sa https://drive.google.com/).');
                }
            }],
            'smer_id' => ['required', 'integer', 'exists:smer,smer_id'],
            'predmet_id' => ['nullable', 'required_with:fajl', 'integer',
                Rule::exists('predmet', 'predmet_id')->where('smer_id', $zahtev->integer('smer_id'))],
            'tip_materijala_id' => ['nullable', 'integer', 'exists:tip_materijala,tip_materijala_id'],
            'podtip_materijala_id' => ['nullable', 'integer', 'exists:podtip_materijala,podtip_materijala_id'],
            'skolska_godina' => ['nullable', 'string', self::SKOLSKA_GODINA],
        ], FajlMaterijala::poruke() + ['fajl.required_without' => 'Dodaj fajl ili link ka Drive folderu.']);

        $fajl = $zahtev->file('fajl');
        if ($fajl && PoslatiMaterijal::sum('velicina') + $fajl->getSize() > self::MAKS_UKUPNO) {
            return response()->json(['message' => 'Trenutno previše materijala čeka pregled. Pokušaj ponovo sutra.'], 503);
        }

        // Isti fajl za isti predmet se ne prima dvaput, ni kad je već objavljen ni kad još čeka.
        $otisak = null;
        if ($fajl) {
            $otisak = Materijal::otisakFajla($fajl->getRealPath());
            Materijal::proveriDaNePostoji($otisak, (int) $podaci['predmet_id']);
            if (PoslatiMaterijal::where('otisak', $otisak)->where('predmet_id', $podaci['predmet_id'])->exists()) {
                throw new FajlVecPostoji();
            }
        }

        unset($podaci['fajl']);
        $poslati = PoslatiMaterijal::create($podaci + [
            'korisnik_id' => Auth::id(),
        ] + ($fajl ? [
            'naziv' => $fajl->getClientOriginalName(),
            'vrsta_fajla' => $fajl->getMimeType(),
            'velicina' => $fajl->getSize(),
            'putanja' => $fajl->store('na-cekanju', 'local'),
            'otisak' => $otisak,
        ] : []));

        if (!Auth::check()) {
            PoslatiMaterijal::zapamtiUSesiji($zahtev, $poslati);
        }

        return response()->json(['message' => 'Materijal je poslat na odobrenje.'], 201);
    }

    public function index()
    {
        $this->admin();
        $tipoviMaterijala = TipMaterijala::all();
        $tipovi = $tipoviMaterijala->pluck('naziv', 'tip_materijala_id');

        $poslati = PoslatiMaterijal::with(['smer.departman', 'smer.nivoStudija', 'predmet', 'podtipMaterijala', 'korisnik'])
            ->orderBy('poslati_materijal_id')->limit(100)->get();
        $objavljeni = Materijal::saIstimSadrzajem($poslati->pluck('otisak')->filter()->values()->all())->groupBy('otisak');

        return Inertia::render('AdminMaterijali', [
            'tipoviMaterijala' => $tipoviMaterijala,
            'poslati' => $poslati->map(fn (PoslatiMaterijal $p) => [
                'id' => $p->poslati_materijal_id,
                'naziv' => $p->naziv,
                'velicina' => $p->velicina,
                'veza' => $p->veza,
                'poslato' => $p->poslato?->toIso8601String(),
                'posiljalac' => $p->korisnik && !$p->korisnik->jeObrisan()
                    ? "{$p->korisnik->ime} {$p->korisnik->prezime} ({$p->korisnik->email})" : null,
                'slika' => str_starts_with((string) $p->vrsta_fajla, 'image/') && in_array($p->vrsta_fajla, self::ZA_PREGLED, true),
                'smer' => $p->smer ? [
                    'smer_id' => $p->smer->smer_id,
                    'naziv_smera' => $p->smer->naziv_smera,
                    'departman' => $p->smer->departman->naziv,
                    'nivo_studija' => $p->smer->nivoStudija->nivo_studija,
                    'nivo_studija_id' => $p->smer->nivo_studija_id,
                ] : null,
                'predmet_id' => $p->predmet_id,
                'godina' => $p->predmet?->godina,
                'predmet' => $p->predmet?->naziv,
                'tip' => $tipovi[$p->tip_materijala_id] ?? $p->podtipMaterijala?->tip?->naziv,
                'podtip' => $p->podtipMaterijala?->naziv,
                'skolska_godina' => $p->skolska_godina,
                'vec_objavljen' => $objavljeni->get($p->otisak, collect())->map->mesto(),
            ]),
        ]);
    }

    public function fajl(string $id)
    {
        $this->admin();
        $poslati = PoslatiMaterijal::whereNotNull('putanja')->findOrFail($id);
        abort_unless(Storage::disk('local')->exists($poslati->putanja), 404);

        return Storage::disk('local')->response($poslati->putanja, $poslati->naziv, [
            'Content-Type' => $poslati->vrsta_fajla,
            'X-Content-Type-Options' => 'nosniff',
        ], in_array($poslati->vrsta_fajla, self::ZA_PREGLED, true) ? 'inline' : 'attachment');
    }

    public function odobri(Request $zahtev, string $id)
    {
        $admin = $this->admin();
        $podaci = $zahtev->validate([
            'naziv' => ['required', 'string', 'max:200', function (string $polje, mixed $naziv, Closure $odbij) {
                $ekstenzija = strtolower(pathinfo((string) $naziv, PATHINFO_EXTENSION));
                if (!FajlMaterijala::bezbedanNaziv((string) $naziv) || !in_array($ekstenzija, FajlMaterijala::EKSTENZIJE, true)) {
                    $odbij('Naziv mora da zadrži ekstenziju fajla (npr. .pdf) i ne sme da sadrži kose crte.');
                }
            }],
            'predmet_id' => ['required', 'integer', 'exists:predmet,predmet_id'],
            'podtip_materijala_id' => ['required', 'integer', 'exists:podtip_materijala,podtip_materijala_id'],
            'skolska_godina' => ['required', 'string', self::SKOLSKA_GODINA],
        ]);

        // Zaključan red: dvostruki klik ne sme da objavi isti fajl dvaput.
        $posiljalac = DB::transaction(function () use ($id, $podaci, $admin) {
            $poslati = PoslatiMaterijal::whereNotNull('putanja')->lockForUpdate()->findOrFail($id);
            abort_unless(Storage::disk('local')->exists($poslati->putanja), 410, 'Fajl više ne postoji na serveru.');
            $poslati->objavi($podaci, $admin);
            return $poslati->korisnik;
        });

        $this->javiPosiljaocu($posiljalac, $podaci);

        return response()->json(['message' => 'Materijal je objavljen.']);
    }

    /** Odbija fajl, ili skida sa spiska vezu ka Drive-u koja je obrađena. */
    public function ukloni(string $id)
    {
        $admin = $this->admin();
        PoslatiMaterijal::findOrFail($id)->ukloni();
        $admin->zabeleziAkcijuKorisnika('Brisanje', "Uklonjen poslati materijal: {$id}");

        return response()->json(['message' => 'Uklonjeno sa spiska.']);
    }

    /** Najviše jedan mejl na sat, jer se više fajlova istog studenta obično odobrava zaredom. */
    private function javiPosiljaocu(?Korisnik $korisnik, array $podaci): void
    {
        if (!$korisnik || $korisnik->jeObrisan() || !Cache::add("materijal-objavljen:{$korisnik->korisnik_id}", true, now()->addHour())) {
            return;
        }
        try {
            $predmet = Predmet::findOrFail($podaci['predmet_id']);
            Mail::to($korisnik->email)->send(new MaterijalObjavljen(
                $podaci['naziv'], $predmet->naziv, url("/smerovi/{$predmet->smer_id}?predmet={$predmet->predmet_id}")
            ));
        } catch (\Throwable $e) {
            report($e); // Materijal je objavljen i kad mejl ne ode.
        }
    }
}
