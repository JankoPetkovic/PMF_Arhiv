<?php

namespace App\Http\Controllers;

use App\Models\IspitniKalendar;
use App\Models\Korisnik;
use App\Services\IspitniRok;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * /admin/kalendar: admin postavlja PDF akademskog kalendara i unosi datume ispitnih rokova.
 * Termine ispita sajt preuzima sam (komanda `rokovi:osvezi`); ovde su samo prijava i trajanje rokova.
 * Svima osim admina stranica vraća 404.
 */
class KontrolerKalendara extends Controller
{
    private function samoAdmin(): void
    {
        /** @var Korisnik|null $korisnik */
        $korisnik = Auth::user();
        abort_unless($korisnik && $korisnik->tipUloge?->naziv === 'Admin', 404);
    }

    public function index()
    {
        $this->samoAdmin();

        return Inertia::render('AdminKalendar', [
            'kalendari' => IspitniKalendar::orderByDesc('skolska_godina')->get()->map(fn ($k) => [
                'skolska_godina' => $k->skolska_godina,
                'naziv' => $k->naziv(),
                'pdf' => $k->pdfAdresa(),
                'rokovi' => $k->rokovi,
                'azurirano' => $k->azurirano?->toDateString(),
            ]),
            'sablon' => config('ispitni_rokovi.sablon'),
            'grupe' => IspitniRok::OPIS_GRUPE,
            'istice' => IspitniRok::kalendarIstice(),
        ]);
    }

    public function sacuvaj(Request $zahtev)
    {
        $this->samoAdmin();

        $podaci = $zahtev->validate([
            'skolska_godina' => 'required|integer|min:2020|max:2100',
            'pdf' => 'nullable|file|mimes:pdf|max:20480',
            'rokovi' => 'required|json',
        ], [
            'pdf.mimes' => 'Kalendar mora biti PDF.',
            'pdf.max' => 'PDF može imati najviše 20 MB.',
        ]);
        $rokovi = $this->proveriRokove(json_decode($podaci['rokovi'], true));

        $kalendar = IspitniKalendar::firstOrNew(['skolska_godina' => $podaci['skolska_godina']]);
        if ($zahtev->hasFile('pdf')) {
            if ($kalendar->pdf) {
                Storage::disk('kalendari')->delete($kalendar->pdf);
            }
            $kalendar->pdf = $zahtev->file('pdf')->storeAs(
                '',
                "akademski-kalendar-{$podaci['skolska_godina']}-" . ($podaci['skolska_godina'] + 1) . '.pdf',
                'kalendari'
            );
        }
        $kalendar->rokovi = $rokovi;
        $kalendar->azurirano = now();
        $kalendar->save();

        Auth::user()?->zabeleziAkcijuKorisnika('Ažuriranje', "Akademski kalendar {$kalendar->naziv()}");

        // Termine ispita preuzima zakazana komanda `rokovi:osvezi` (na 6 sati): sajt fakulteta je spor,
        // pa preuzimanje svih programa traje i 15-20 minuta i ne ide u web zahtev.
        return redirect('/admin/kalendar')->with('success', "Kalendar {$kalendar->naziv()} je sačuvan. Termini ispita stižu sa sajta PMF-a pri sledećem osvežavanju (najkasnije za 6 sati).");
    }

    public function obrisi(int $godina)
    {
        $this->samoAdmin();

        $kalendar = IspitniKalendar::where('skolska_godina', $godina)->firstOrFail();
        if ($kalendar->pdf) {
            Storage::disk('kalendari')->delete($kalendar->pdf);
        }
        $kalendar->delete();
        Auth::user()?->zabeleziAkcijuKorisnika('Brisanje', "Akademski kalendar {$kalendar->naziv()}");

        return redirect('/admin/kalendar')->with('success', "Kalendar {$kalendar->naziv()} je obrisan.");
    }

    /** Rokovi iz forme: naziv, idir, prijava i bar jedna grupa sa trajanjem; datumi Y-m-d, od <= do. */
    private function proveriRokove(mixed $rokovi): array
    {
        $greska = fn (string $poruka) => throw ValidationException::withMessages(['rokovi' => $poruka]);
        $datum = fn ($d) => is_string($d) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) && checkdate((int) substr($d, 5, 2), (int) substr($d, 8, 2), (int) substr($d, 0, 4));
        $period = fn ($p) => is_array($p) && count($p) === 2 && $datum($p[0]) && $datum($p[1]) && $p[0] <= $p[1];

        if (!is_array($rokovi) || !$rokovi) {
            $greska('Unesite bar jedan ispitni rok.');
        }

        $cisti = [];
        foreach (array_values($rokovi) as $i => $rok) {
            $naziv = trim((string) ($rok['naziv'] ?? ''));
            $red = $naziv !== '' ? "Rok „{$naziv}”" : 'Rok ' . ($i + 1);
            if ($naziv === '' || mb_strlen($naziv) > 60) {
                $greska("{$red}: unesite naziv (najviše 60 znakova).");
            }
            $idir = filter_var($rok['idir'] ?? null, FILTER_VALIDATE_INT);
            if ($idir === false || $idir < 1 || $idir > 99) {
                $greska("{$red}: broj roka na sajtu PMF-a (idir) mora biti ceo broj od 1 do 99.");
            }
            if (!$period($rok['prijava'] ?? null)) {
                $greska("{$red}: unesite oba datuma prijave, početak pre kraja.");
            }
            $trajanje = [];
            foreach (array_keys(IspitniRok::OPIS_GRUPE) as $grupa) {
                $p = $rok['trajanje'][$grupa] ?? null;
                if (!$p || ($p[0] ?? '') === '' && ($p[1] ?? '') === '') {
                    continue; // grupa nema ovaj rok
                }
                if (!$period($p)) {
                    $greska("{$red}: trajanje za {$this->opisGrupe($grupa)} treba oba datuma, početak pre kraja.");
                }
                $trajanje[$grupa] = [$p[0], $p[1]];
            }
            if (!$trajanje) {
                $greska("{$red}: unesite trajanje roka bar za jednu grupu.");
            }
            $cisti[] = ['naziv' => $naziv, 'idir' => $idir, 'prijava' => [$rok['prijava'][0], $rok['prijava'][1]], 'trajanje' => $trajanje];
        }

        usort($cisti, fn ($a, $b) => $a['prijava'][0] <=> $b['prijava'][0]);
        return $cisti;
    }

    private function opisGrupe(string $grupa): string
    {
        return IspitniRok::OPIS_GRUPE[$grupa];
    }
}
