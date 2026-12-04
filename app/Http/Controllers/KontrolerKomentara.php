<?php

namespace App\Http\Controllers;

use App\Models\Komentar;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class KontrolerKomentara extends Controller
{
    /** Komentari jednog predmeta ili materijala, najnoviji prvi. Dostupno svima. */
    public function index(Request $zahtev)
    {
        $cilj = $zahtev->validate($this->pravilaCilja());

        $komentari = Komentar::with('korisnik')
            ->where($cilj)
            ->orderByDesc('datum')
            ->orderByDesc('komentar_id')
            ->limit(200)
            ->get();

        return response()->json($komentari->map(fn (Komentar $k) => $k->zaPrikaz(Auth::user())));
    }

    public function store(Request $zahtev)
    {
        /** @var \App\Models\Korisnik $korisnik */
        $korisnik = Auth::user();

        if (!$korisnik->statusVerifikacije()['verifikovan']) {
            return response()->json(['message' => 'Nalog mora biti verifikovan da biste komentarisali.'], 403);
        }

        $podaci = $zahtev->validate($this->pravilaCilja() + [
            'telo' => ['required', 'string', 'max:1000'],
        ]);

        $komentar = Komentar::create($podaci + ['korisnik_id' => $korisnik->korisnik_id, 'datum' => now()]);
        $korisnik->zabeleziAkcijuKorisnika('Kreiranje', "Dodat komentar: {$komentar->komentar_id}");

        return response()->json($komentar->zaPrikaz($korisnik), 201);
    }

    public function destroy(string $id)
    {
        /** @var \App\Models\Korisnik $korisnik */
        $korisnik = Auth::user();
        $komentar = Komentar::findOrFail($id);

        if (!$komentar->mozeObrisati($korisnik)) {
            return response()->json(['message' => 'Nemate pravo da obrišete ovaj komentar.'], 403);
        }

        $komentar->delete();
        $korisnik->zabeleziAkcijuKorisnika('Brisanje', "Obrisan komentar: {$id}");

        return response()->noContent();
    }

    // Tačno jedan cilj: predmet_id ili materijal_id.
    private function pravilaCilja(): array
    {
        return [
            'predmet_id' => ['required_without:materijal_id', 'prohibits:materijal_id', 'integer', 'exists:predmet,predmet_id'],
            'materijal_id' => ['required_without:predmet_id', 'integer', Rule::exists('materijal', 'materijal_id')->whereNull('datum_brisanja')],
        ];
    }
}
