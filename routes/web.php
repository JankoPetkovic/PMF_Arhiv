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
use App\Http\Controllers\KontrolerKomentara;
use App\Http\Controllers\KontrolerDonacija;
use App\Http\Controllers\KontrolerAnalitike;
use App\Http\Controllers\KontrolerKalendara;
use App\Http\Controllers\KontrolerPoslatihMaterijala;
use App\Http\Controllers\KontrolerDuplikata;

//Kontroler pocetne stranice
Route::get('/', [KontrolerPocetneStranice::class, 'index'])->name('home');

// Cron sa hosting panela (na 5 minuta); bez sesije, kolačića i beleženja posete.
Route::get('/cron/{kljuc}', [\App\Http\Controllers\KontrolerCrona::class, 'pokreni'])
    ->middleware('throttle:20,1')
    ->withoutMiddleware([
        \App\Http\Middleware\ZabeleziPosetu::class,
        \App\Http\Middleware\HandleInertiaRequests::class,
        \Illuminate\Session\Middleware\StartSession::class,
        \Illuminate\View\Middleware\ShareErrorsFromSession::class,
        \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
        \Illuminate\Cookie\Middleware\EncryptCookies::class,
        \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ]);

// Kratak link za deljenje materijala (npr. /m/123/matematika-1)
Route::get('/m/{id}/{slug?}', [KontrolerMaterijala::class, 'deli'])
    ->where('id', '[0-9]+')
    ->name('materijali.deli');

// Stranica materijala i komentari (čitanje je javno)
Route::get('/materijal/{id}', [KontrolerMaterijala::class, 'stranica'])
    ->where('id', '[0-9]+')
    ->name('materijali.stranica');
Route::post('/materijal/{id}/preuzeto', [KontrolerAnalitike::class, 'preuzeto'])
    ->where('id', '[0-9]+')
    ->middleware('throttle:60,1');
Route::get('/komentari', [KontrolerKomentara::class, 'index'])->name('komentari.index');
Route::middleware('auth')->group(function () {
    Route::post('/komentari', [KontrolerKomentara::class, 'store'])->middleware('throttle:20,1')->name('komentari.store');
    Route::delete('/komentari/{id}', [KontrolerKomentara::class, 'destroy'])->name('komentari.destroy');
});

// Dobrovoljni prilozi: broj računa i IPS QR kod (podaci iz .env)
Route::get('/podrzi', [KontrolerDonacija::class, 'index'])->name('donacije');

// Uslovi korišćenja i privatnost
Route::inertia('/pravila', 'Pravila')->name('pravila');

// Brisanje sopstvenog naloga (potvrda lozinkom)
Route::delete('/nalog', [KontrolerKorisnika::class, 'obrisiNalog'])->middleware(['auth', 'throttle:5,1']);
// Zahtev za ručnu verifikaciju, kada kod ne stigne mejlom
Route::post('/verifikacija/rucno', [KontrolerKorisnika::class, 'zatraziRucnuVerifikaciju'])->middleware(['auth', 'throttle:5,1']);

// Upis uplata za godišnji cilj (samo admin, provera u kontroleru).
Route::post('/podrzi/uplate', [KontrolerDonacija::class, 'dodajUplatu']);
Route::delete('/podrzi/uplate/{id}', [KontrolerDonacija::class, 'obrisiUplatu'])->where('id', '[0-9]+');

// Analitika sajta: samo admin (stavka u meniju), svima ostalima 404.
Route::get('/analitika', [KontrolerAnalitike::class, 'index'])->name('analitika');

// Akademski kalendar (PDF i datumi ispitnih rokova): samo admin, svima ostalima 404.
Route::get('/admin/kalendar', [KontrolerKalendara::class, 'index'])->name('admin.kalendar');
Route::post('/admin/kalendar', [KontrolerKalendara::class, 'sacuvaj']);
Route::delete('/admin/kalendar/{godina}', [KontrolerKalendara::class, 'obrisi'])->where('godina', '[0-9]+');

// Slanje materijala bez verifikovanog naloga; ide na odobrenje. Poseban brojač, da slanje ne potroši pokušaje prijave.
Route::post('/materijali/posalji', [KontrolerPoslatihMaterijala::class, 'posalji'])->middleware('throttle:40,1,posalji-materijal')->name('materijali.posalji');
// Pregled i odobravanje poslatih materijala: samo admin, svima ostalima 404.
Route::get('/admin/materijali', [KontrolerPoslatihMaterijala::class, 'index'])->name('admin.materijali');
Route::get('/admin/materijali/{id}/fajl', [KontrolerPoslatihMaterijala::class, 'fajl'])->where('id', '[0-9]+');
Route::post('/admin/materijali/{id}/objavi', [KontrolerPoslatihMaterijala::class, 'odobri'])->where('id', '[0-9]+');
Route::delete('/admin/materijali/{id}', [KontrolerPoslatihMaterijala::class, 'ukloni'])->where('id', '[0-9]+');
// Isti fajlovi objavljeni više puta: samo admin, svima ostalima 404.
Route::get('/admin/duplikati', [KontrolerDuplikata::class, 'index'])->name('admin.duplikati');
Route::post('/admin/duplikati/obrisi', [KontrolerDuplikata::class, 'obrisi']);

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
// Reset šifre uz odobrenje administratora, kada kod ne stigne mejlom
Route::post('/reset-sifre/rucno', [KontrolerKorisnika::class, 'zatraziRucniReset'])->middleware('throttle:10,1');
Route::post('/reset-sifre/rucno/nova', [KontrolerKorisnika::class, 'postaviSifruPosleOdobrenja'])->middleware('throttle:5,1');


//Kontroler Tipova materijala
Route::resource('tipovi-materijala', KontrolerTipaMaterijala::class);

//Kontroler Podtipova materijala
Route::resource('podtipovi-materijala', KontrolerPodtipovaMaterijala::class);
// Lista je javna jer se smer bira vec pri registraciji.
Route::resource('smerovi', KontrolerSmerova::class)->only(['index', 'show']);
Route::get('materijali/eksport', [KontrolerMaterijala::class, 'eksportujMaterijale'])->name('materijali.eksport');
Route::post('materijali/{id}/ocena', [KontrolerMaterijala::class, 'oceni'])->middleware('auth');
Route::resource('materijali', KontrolerMaterijala::class)->only(['index']);

Route::resource('departmani', KontrolerDepartmana::class)->only(['index']);
Route::resource('predmeti', KontrolerPredmeta::class)->except(['store']);


//Kontroler Nivoa studija
Route::resource('nivo-studija', KontrolerNivoaStudija::class);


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
    Route::post('/admin/korisnici/{id}/verifikacija', [KontrolerAdminKorisnika::class, 'odobriVerifikaciju']);
    Route::delete('/admin/korisnici/{id}/verifikacija', [KontrolerAdminKorisnika::class, 'odbijVerifikaciju']);
    Route::post('/admin/korisnici/{id}/reset-sifre', [KontrolerAdminKorisnika::class, 'odobriResetSifre']);
    Route::delete('/admin/korisnici/{id}/reset-sifre', [KontrolerAdminKorisnika::class, 'odbijResetSifre']);


    //Kontroler departmana
    Route::resource('departmani', KontrolerDepartmana::class)->only(['store']);
    //Kontroler Smerova
    Route::resource('smerovi', KontrolerSmerova::class)->except(['index', 'show']);

    //Kontroler Predmeta
    Route::resource('predmeti', KontrolerPredmeta::class)->only(['store']);

});

