<?php

namespace App\Http\Controllers;

use App\Models\Korisnik;
use App\Models\Uplata;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class KontrolerDonacija extends Controller
{
    /**
     * Broj računa u obliku od 18 cifara, kakav traži IPS QR kod.
     * Prima "160-123456-78" (sredina se dopunjuje nulama) ili 18 cifara. Inače null.
     */
    public static function racun(): ?string
    {
        $unos = trim((string) config('donacije.racun'));
        if ($unos === '') {
            return null;
        }

        $delovi = explode('-', preg_replace('/\s+/', '', $unos));
        if (count($delovi) === 3 && ctype_digit(implode('', $delovi))
            && strlen($delovi[0]) === 3 && strlen($delovi[2]) === 2 && strlen($delovi[1]) <= 13) {
            $racun = $delovi[0] . str_pad($delovi[1], 13, '0', STR_PAD_LEFT) . $delovi[2];
        } else {
            $racun = preg_replace('/\D/', '', $unos);
        }

        return strlen($racun) === 18 ? $racun : null;
    }

    public static function ukljucene(): bool
    {
        return self::racun() !== null && trim((string) config('donacije.primalac')) !== '';
    }

    /** Podaci koje stranica prikazuje, ili null kad donacije nisu podešene. */
    public static function podaci(): ?array
    {
        if (!self::ukljucene()) {
            return null;
        }

        $racun = self::racun();
        // Znak | razdvaja polja u IPS kodu, pa ne sme da se pojavi u tekstu.
        $ocisti = fn ($tekst, $duzina) => mb_substr(str_replace('|', ' ', trim((string) $tekst)), 0, $duzina);

        return [
            'primalac' => $ocisti(config('donacije.primalac'), 70),
            'mesto' => $ocisti(config('donacije.mesto'), 35) ?: null,
            'racun' => $racun,
            'racun_prikaz' => substr($racun, 0, 3) . '-' . substr($racun, 3, 13) . '-' . substr($racun, 16, 2),
            'svrha' => $ocisti(config('donacije.svrha'), 35),
            'sifra_placanja' => preg_replace('/\D/', '', (string) config('donacije.sifra_placanja')) ?: '289',
        ];
    }

    /**
     * Stranica za dobrovoljne priloge: broj računa i IPS QR kod.
     * Ruta: GET /podrzi (ime: donacije).
     */
    public function index()
    {
        return Inertia::render('Podrzi', [
            'donacije' => self::podaci(),
            'cilj' => Uplata::stanjeCilja(),
            // Spisak za upis i brisanje uplata vidi samo admin.
            'uplate' => self::admin()
                ? Uplata::oveGodine()->orderByDesc('datum')->orderByDesc('uplata_id')->get(['uplata_id', 'iznos', 'datum', 'darodavac'])
                : null,
        ]);
    }

    private static function admin(): ?Korisnik
    {
        /** @var Korisnik|null $korisnik */
        $korisnik = Auth::user();
        return $korisnik && $korisnik->tipUloge?->naziv === 'Admin' ? $korisnik : null;
    }

    /** Admin ručno upisuje uplatu sa izvoda banke; ulazi u godišnji cilj. */
    public function dodajUplatu(Request $zahtev)
    {
        $admin = self::admin() ?? abort(404);

        $podaci = $zahtev->validate([
            'iznos' => ['required', 'integer', 'min:1', 'max:10000000'],
            'datum' => ['required', 'date', 'before_or_equal:today'],
            'darodavac' => ['nullable', 'string', 'max:60'],
        ], [], ['iznos' => 'iznos', 'datum' => 'datum', 'darodavac' => 'ime']);

        $uplata = Uplata::create($podaci + ['korisnik_id' => $admin->korisnik_id]);
        $admin->zabeleziAkcijuKorisnika('Kreiranje', "Upisana uplata: {$uplata->uplata_id} ({$uplata->iznos} RSD)");

        return back();
    }

    public function obrisiUplatu(string $id)
    {
        $admin = self::admin() ?? abort(404);

        Uplata::findOrFail($id)->delete();
        $admin->zabeleziAkcijuKorisnika('Brisanje', "Obrisana uplata: {$id}");

        return back();
    }
}
