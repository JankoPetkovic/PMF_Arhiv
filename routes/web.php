<?php

use Inertia\Inertia;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

use Illuminate\Http\Request;

use App\Http\Controllers\KontrolerPocetneStranice;
use App\Http\Controllers\KontrolerKorisnika;
use App\Http\Controllers\KontrolerMaterijala;
use App\Http\Controllers\KontrolerPredmeta;
use App\Http\Controllers\KontrolerTipaMaterijala;
use App\Http\Controllers\KontrolerNivoaStudija;
use App\Http\Controllers\KontrolerDepartmana;
use App\Http\Controllers\KontrolerSmerova;
use App\Http\Controllers\KontrolerPodtipovaMaterijala;
use App\Http\Controllers\KontrolerAdminKorisnika;
use App\Http\Controllers\KontrolerDriveImporta;
use App\Http\Controllers\KontrolerParlamentObjava;
use App\Http\Controllers\KontrolerAnkete;
use App\Http\Controllers\KontrolerKomentara;

//Kontroler pocetne stranice
Route::get('/', [KontrolerPocetneStranice::class, 'index'])->name('home');

// Kratak link za deljenje materijala (npr. /m/123/matematika-1)
Route::get('/m/{id}/{slug?}', [KontrolerMaterijala::class, 'deli'])
    ->where('id', '[0-9]+')
    ->name('materijali.deli');

// Stranica materijala i komentari (čitanje je javno)
Route::get('/materijal/{id}', [KontrolerMaterijala::class, 'stranica'])
    ->where('id', '[0-9]+')
    ->name('materijali.stranica');
Route::get('/komentari', [KontrolerKomentara::class, 'index'])->name('komentari.index');
Route::middleware('auth')->group(function () {
    Route::post('/komentari', [KontrolerKomentara::class, 'store'])->middleware('throttle:20,1')->name('komentari.store');
    Route::delete('/komentari/{id}', [KontrolerKomentara::class, 'destroy'])->name('komentari.destroy');
});

//Kontroler Korisnika
Route::get('korisnik/registracija', [KontrolerKorisnika::class, 'create'])->name('korisnik.create');
Route::post('korisnik', [KontrolerKorisnika::class, 'store'])->name('korisnik.store');
Route::post('/prijava', [KontrolerKorisnika::class, 'prijava'])->middleware('throttle:10,1');
Route::post('/odjava', [KontrolerKorisnika::class, 'odjava']); 
Route::get('/status-verifikacije', [KontrolerKorisnika::class, 'statusVerifikacije']);
Route::post('/posalji-verifikaciju', [KontrolerKorisnika::class, 'posaljiVerifikaciju']);
Route::post('/potvrdi-verifikaciju', [KontrolerKorisnika::class, 'potvrdiVerifikaciju']);
Route::post('/prijavi-problem', [KontrolerKorisnika::class, 'prijaviProblem'])->middleware('throttle:10,1');
Route::post('/zatrazi-reset-sifre', [KontrolerKorisnika::class, 'zatraziResetSifre']);
Route::post('/potvrdi-kod-reset', [KontrolerKorisnika::class, 'potvrdiKodZaReset']);
Route::post('/reset-sifre', [KontrolerKorisnika::class, 'resetujSifru']);


//Kontroler Tipova materijala
Route::resource('tipovi-materijala', KontrolerTipaMaterijala::class);

//Kontroler Podtipova materijala
Route::resource('podtipovi-materijala', KontrolerPodtipovaMaterijala::class);
Route::resource('smerovi', KontrolerSmerova::class)->only(['show']);
Route::get('materijali/eksport', [KontrolerMaterijala::class, 'eksportujMaterijale'])->name('materijali.eksport');
Route::post('materijali/{id}/ocena', [KontrolerMaterijala::class, 'oceni'])->middleware('auth');
Route::resource('materijali', KontrolerMaterijala::class)->only(['index']);

Route::resource('departmani', KontrolerDepartmana::class)->only(['index']);
Route::resource('predmeti', KontrolerPredmeta::class)->except(['store']);


//Kontroler Nivoa studija
Route::resource('nivo-studija', KontrolerNivoaStudija::class);

// Objave parlamenta — javni pregled (carousel vodi ovde). Ceo feature iza flag-a.
if (config('parlament.prikazi')) {
    Route::get('/parlament', [KontrolerParlamentObjava::class, 'index'])->name('parlament.index');
    // Slanje odgovora na anketu — javno (identitet se prikuplja u formi).
    Route::post('/anketa/{anketaId}/odgovor', [KontrolerAnkete::class, 'posaljiOdgovor'])->middleware('throttle:20,1');
}

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('korisnik', KontrolerKorisnika::class)->except(['create', 'store']);
    Route::resource('materijali', KontrolerMaterijala::class)->names(['store' => 'materijali.sacuvaj'])->except(['index', 'edit']);
    Route::get('materijali/{id}/izmena', [KontrolerMaterijala::class, 'edit'])->name('materijali.edit');
    Route::post('materijal.prijavi', [KontrolerMaterijala::class, 'prijaviMaterijal']);
    Route::get('export-problema', [KontrolerAdminKorisnika::class, 'exportProblema']);
    Route::get('export-strukture-fakulteta', [KontrolerAdminKorisnika::class, 'exportStrukturaFakulteta']);
    Route::get('export-korisnickih-akcija', [KontrolerAdminKorisnika::class, 'exportKorisnickihAkcija']);

    // Admin: Drive import
    Route::get('/admin/import-drive', [KontrolerDriveImporta::class, 'prikaziStranu'])->name('admin.import-drive');
    Route::get('/admin/drive/fajlovi', [KontrolerDriveImporta::class, 'vratiSadrzajFoldera']);
    Route::post('/admin/drive/uvezi', [KontrolerDriveImporta::class, 'uveziFajlove']);

    // Admin: upravljanje ulogama korisnika
    Route::get('/admin/korisnici', [KontrolerAdminKorisnika::class, 'prikaziUpravljanjeUlogama'])->name('admin.korisnici');
    Route::patch('/admin/korisnici/{id}/uloga', [KontrolerAdminKorisnika::class, 'dodeliUlogu']);

    // Objave parlamenta — upravljanje (samo predstavnik, provera u kontroleru)
    if (config('parlament.prikazi')) {
        Route::post('/parlament', [KontrolerParlamentObjava::class, 'store']);
        Route::post('/parlament/{id}', [KontrolerParlamentObjava::class, 'update']); // POST zbog multipart (slika)
        Route::delete('/parlament/{id}', [KontrolerParlamentObjava::class, 'destroy']);

        // Ankete (poll-ovi) na objavama
        Route::post('/parlament/{objavaId}/anketa', [KontrolerAnkete::class, 'sacuvaj']);
        Route::delete('/parlament/{objavaId}/anketa', [KontrolerAnkete::class, 'obrisi']);
        Route::get('/anketa/{anketaId}/rezultati', [KontrolerAnkete::class, 'eksport'])->name('anketa.rezultati');
        Route::get('/anketa/{anketaId}/rezime', [KontrolerAnkete::class, 'rezime']);
    }

    //Kontroler departmana
    Route::resource('departmani', KontrolerDepartmana::class)->only(['store']);
    //Kontroler Smerova
    Route::resource('smerovi', KontrolerSmerova::class)->except(['show']);

    //Kontroler Predmeta
    Route::resource('predmeti', KontrolerPredmeta::class)->only(['store']);

});

