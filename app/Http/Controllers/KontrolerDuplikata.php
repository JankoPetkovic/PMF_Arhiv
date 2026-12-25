<?php

namespace App\Http\Controllers;

use App\Models\Korisnik;
use App\Models\Materijal;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * /admin/duplikati: grupe materijala sa istim sadržajem, iz kojih admin bira šta ostaje.
 * Svima osim admina vraća 404.
 */
class KontrolerDuplikata extends Controller
{
    private function admin(): Korisnik
    {
        /** @var Korisnik|null $korisnik */
        $korisnik = Auth::user();
        abort_unless($korisnik && $korisnik->tipUloge?->naziv === 'Admin', 404);
        return $korisnik;
    }

    public function index()
    {
        $this->admin();

        $duplikati = Materijal::grupeDuplikata();
        EloquentCollection::make($duplikati->flatten(1))->load('korisnik')->loadCount(['komentari', 'ocene']);

        $grupe = $duplikati->map(function (Collection $grupa) {
            // Predlog: na svakom predmetu ostaje kopija sa najviše komentara i ocena, a među jednakima najstarija.
            $ostaju = $grupa->sortBy([
                fn ($a, $b) => $b->komentari_count + $b->ocene_count <=> $a->komentari_count + $a->ocene_count,
                fn ($a, $b) => $a->materijal_id <=> $b->materijal_id,
            ])->unique('predmet_id')->modelKeys();

            return [
                'otisak' => $grupa->first()->otisak,
                'isti_predmet' => count($ostaju) < $grupa->count(),
                'velicina' => Storage::disk('public')->size($grupa->first()->vratiPutanju()),
                'materijali' => $grupa->map(fn (Materijal $m) => $m->mesto() + [
                    'dodato' => substr((string) $m->datum_dodavanja, 0, 10),
                    'autor' => $m->korisnik && !$m->korisnik->jeObrisan() ? "{$m->korisnik->ime} {$m->korisnik->prezime}" : null,
                    'komentara' => $m->komentari_count,
                    'ocena' => $m->ocene_count,
                    'visak' => !in_array($m->materijal_id, $ostaju, true),
                ])->values(),
            ];
        });

        return Inertia::render('AdminDuplikati', [
            // Prvo pravi duplikati (isti predmet), pa isti fajl na različitim predmetima.
            'grupe' => $grupe->sortByDesc('isti_predmet')->values(),
            'neuporedjenih' => Materijal::whereNull('otisak')->count(),
        ]);
    }

    /** Briše izabrane kopije. Bar jedna kopija svakog fajla mora da ostane, inače se ne briše ništa. */
    public function obrisi(Request $zahtev)
    {
        $admin = $this->admin();
        $podaci = $zahtev->validate([
            'materijali' => ['required', 'array', 'max:1000'],
            'materijali.*' => ['integer', 'distinct'],
        ]);

        $obrisani = DB::transaction(function () use ($podaci) {
            $izabrani = Materijal::whereKey($podaci['materijali'])->get();
            if ($izabrani->contains('otisak', null)) {
                throw ValidationException::withMessages(['materijali' => 'Izabran je materijal koji nije duplikat. Osveži stranicu.']);
            }

            // Zaključane sve kopije: brisanje iz dve kartice ne sme da ukloni i poslednju.
            $otisci = $izabrani->pluck('otisak')->unique()->values()->all();
            Materijal::whereIn('otisak', $otisci)->lockForUpdate()->get();
            $ostaju = Materijal::saIstimSadrzajem($otisci)->whereNotIn('materijal_id', $izabrani->modelKeys())->pluck('otisak')->unique();
            if ($ostaju->count() < count($otisci)) {
                throw ValidationException::withMessages(['materijali' => 'Bar jedna kopija svakog fajla mora da ostane. Osveži stranicu.']);
            }

            $izabrani->each->delete();
            return $izabrani->modelKeys();
        });

        foreach ($obrisani as $id) {
            $admin->zabeleziAkcijuKorisnika('Brisanje', "Obrisan duplikat materijala: {$id}");
        }

        return response()->json(['obrisani' => $obrisani]);
    }
}
