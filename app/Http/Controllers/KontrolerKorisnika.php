<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;

use App\Support\KodZaPotvrdu;

use App\Http\Controllers\Controller;
use App\Models\Korisnik;
use App\Models\Smer;
use App\Models\PoslatiMaterijal;
use App\Models\Predmet;
use App\Mail\PrijaviProblem;
use App\Mail\ResetSifre;
use Inertia\Inertia;


class KontrolerKorisnika extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return Inertia::render('Registracija');
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $zahtev){
        try {
            $validacija = $zahtev->validate([
                'ime' => 'required|string|max:45',
                'prezime' => 'required|string|max:45',
                'email' => 'required|email|max:45|unique:korisnik,email',
                'sifra' => 'required|string|min:6|confirmed:sifra_potvrda',
                'smerovi' => 'required|array|min:1',
                'smerovi.*' => 'integer|distinct|exists:smer,smer_id',
            ]);

            $korisnik = Korisnik::kreirajKorisnika($validacija);
            $korisnik->zabeleziAkcijuKorisnika('Kreiranje', 'Kreiran korisnik( id: ' . $korisnik->korisnik_id . ', ime: ' . $korisnik->ime . ', prezime: '. $korisnik->prezime . ')');
            Auth::login($korisnik);
            $zahtev->session()->regenerate();
            PoslatiMaterijal::preuzmiIzSesije($zahtev, $korisnik);
            $korisnik->zabeleziAkcijuKorisnika('Prijavljivanje');
            
            return response()->json($korisnik, 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Neispravni podaci.',
                'errors' => $e->errors(),
            ], 422);
        } 
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        if(Auth::check()){
            /** @var \App\Models\Korisnik $prijavljenKorisnik */
            $prijavljenKorisnik = Auth::user();

            if($prijavljenKorisnik->korisnik_id == $id || $prijavljenKorisnik->tipUloge->naziv === 'Admin'){
                $trazeniKorisnik = Korisnik::whereNull('datum_brisanja_naloga')->findOrFail($id);
                $podaciKorisnika = $trazeniKorisnik->prikaziKorisnika();
                $dostupniSmerovi = Smer::all()->toArray();
                $dostupniPredmeti = Predmet::whereIn('smer_id', array_column($podaciKorisnika['smerovi_korisnika'], 'id'))->get()->toArray();
                $podaci = [
                    'korisnik' => $podaciKorisnika,
                    'dostupniSmerovi' => $dostupniSmerovi,
                    'dostupniPredmeti' => $dostupniPredmeti,
                    'cekaKodVerifikacije' => $prijavljenKorisnik->korisnik_id == $id && $trazeniKorisnik->imaVazeciKod(),
                ];
            return Inertia::render("Korisnik", $podaci);
        } 
        }
        else {
            return redirect()->route('home');
        }
        
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $zahtev, string $id)
    {   
        $id = intval($id);
        if(Auth::check()){
            $prijavljenKorisnik = Auth::user();
            if (($prijavljenKorisnik->korisnik_id != $id) && $prijavljenKorisnik?->tipUloge->naziv != 'Admin') {
                abort(401, 'Nemaš dozvolu da menjaš ovog korisnika.');
            }
                $validacija = $zahtev->validate([
                'ime' => 'sometimes|string|max:255',
                'prezime' => 'sometimes|string|max:255',
                'broj_indeksa' => 'sometimes|string|max:50',
                'email' => 'sometimes|string|max:255',
                'sifra' => 'sometimes|string|min:6|confirmed:sifra_potvrda',
                'tip_uloge_korisnika_id' => 'sometimes|integer',
                'datum_verifikacije' => 'sometimes|string|max:255',
                'godina' => 'sometimes|string|max:255',
                'izabraniSmerovi' => 'sometimes|array',
                'izabraniSmerovi.*' => 'integer|exists:smer,smer_id',
            ]);

            $korisnik = Korisnik::findOrFail($id);
            $korisnik->azurirajKorisnika($validacija);
        } else {
            return response()->json([
                'message' => 'Korisnik nije prijavljen',
            ], 401);
        }
        

        
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }

    /**
     * Korisnik briše sopstveni nalog, uz potvrdu lozinkom.
     * Ruta: DELETE /nalog. Materijali ostaju u arhivu bez imena autora.
     */
    public function obrisiNalog(Request $zahtev)
    {
        $zahtev->validate(['sifra' => 'required|string']);

        /** @var Korisnik $korisnik */
        $korisnik = $zahtev->user();

        if (!Hash::check($zahtev->sifra, $korisnik->sifra)) {
            return response()->json(['errors' => ['sifra' => ['Pogrešna lozinka.']]], 422);
        }

        // Sajt ne sme da ostane bez administratora.
        if ($korisnik->tipUloge?->naziv === 'Admin') {
            $drugihAdmina = Korisnik::where('tip_uloge_korisnika_id', $korisnik->tip_uloge_korisnika_id)
                ->whereKeyNot($korisnik->korisnik_id)
                ->whereNull('datum_brisanja_naloga')
                ->count();
            if ($drugihAdmina === 0) {
                return response()->json(['errors' => ['sifra' => ['Vi ste jedini admin. Prvo dodelite admin ulogu nekom drugom.']]], 422);
            }
        }

        $korisnik->obrisiNalog();

        Auth::logout();
        $zahtev->session()->invalidate();
        $zahtev->session()->regenerateToken();

        return response()->json(['poruka' => 'Nalog je obrisan.']);
    }
 
    public function statusVerifikacije(Request $zahtev){
        $korisnickiMejl = $zahtev->get('mejl');
        $korisnik = Korisnik::where('email', $korisnickiMejl)->first();

        if($korisnik){
            return response()->json($korisnik->statusVerifikacije(), 200);
        } else {
            return response()->json([
                'verifikovan' => false,
                'statusVerifikacije' => "Korisnik se ne nalazi u bazi podataka",
            ], 200);
        }
    }

    public function posaljiVerifikaciju(Request $zahtev){
        $zahtev->validate(['mejl' => 'required|email']);

        $korisnickiMejl = $zahtev->input('mejl');

        // Ogranicenje na 5 kodova na sat po mejlu, sa bilo koje IP adrese.
        $kljucOgranicenja = 'verifikacija-kod:' . Str::lower($korisnickiMejl);

        if (RateLimiter::tooManyAttempts($kljucOgranicenja, 5)) {
            return response()->json([
                'message' => 'Previše zahteva. Pokušajte ponovo za ' .
                    ceil(RateLimiter::availableIn($kljucOgranicenja) / 60) . ' minuta.',
            ], 429);
        }

        $korisnik = Korisnik::where('email', $korisnickiMejl)->first();

        if(!$korisnik){
            $korisnik = new Korisnik();
            $korisnik->email = $korisnickiMejl;
            $korisnik->save();
        }

        $poslato = $korisnik->posaljiVerifikaciju();

        // Kod je vec poslat u poslednjem minutu: ne trosi satno ogranicenje.
        if ($poslato === null) {
            $sekundi = $korisnik->sekundiDoNovogKoda();

            return $korisnik->imaVazeciKod()
                ? response()->json(['message' => "Kod je već poslat na mejl. Novi možete zatražiti za {$sekundi} s."], 200)
                : response()->json(['message' => "Novi kod možete zatražiti za {$sekundi} s."], 429);
        }

        RateLimiter::hit($kljucOgranicenja, 3600);

        if (!$poslato) {
            return response()->json(['message' => 'Greška pri slanju emaila.'], 500);
        }

        return response()->json(['message' => 'Kod za verifikaciju je poslat na mejl.'], 200);
    }

    /**
     * Korisnik unosi kod koji mu je stigao mejlom umesto da klikne na link.
     */
    public function potvrdiVerifikaciju(Request $zahtev){
        $zahtev->validate([
            'mejl' => 'required|email',
            'kod' => 'required|string',
        ]);

        $kljucOgranicenja = 'verifikacija-provera:' . $zahtev->ip();

        if (RateLimiter::tooManyAttempts($kljucOgranicenja, 20)) {
            return response()->json(['message' => 'Previše pokušaja. Sačekajte malo.'], 429);
        }

        RateLimiter::hit($kljucOgranicenja, 600);

        $zapis = DB::table('verifikacioni_kodovi')->where('email', $zahtev->mejl)->first();

        if (!$zapis) {
            return response()->json(['message' => 'Kod nije validan.'], 422);
        }

        if (Carbon::parse($zapis->created_at)->addMinutes(KodZaPotvrdu::TRAJANJE_MINUTA)->isPast()) {
            DB::table('verifikacioni_kodovi')->where('email', $zahtev->mejl)->delete();

            return response()->json(['message' => 'Kod je istekao. Zatražite novi.'], 422);
        }

        if (!KodZaPotvrdu::odgovara($zapis->kod, KodZaPotvrdu::normalizuj($zahtev->kod))) {
            $pokusaji = $zapis->pokusaji + 1;

            if ($pokusaji >= KodZaPotvrdu::MAKS_POKUSAJA) {
                DB::table('verifikacioni_kodovi')->where('email', $zahtev->mejl)->delete();
                Log::warning('Verifikacioni kod poništen zbog previše pogrešnih unosa', [
                    'email' => $zahtev->mejl,
                ]);

                return response()->json([
                    'message' => 'Previše pogrešnih pokušaja. Zatražite novi kod.',
                ], 422);
            }

            DB::table('verifikacioni_kodovi')
                ->where('email', $zahtev->mejl)
                ->update(['pokusaji' => $pokusaji]);

            return response()->json([
                'message' => 'Kod nije tačan. Preostalo pokušaja: ' .
                    (KodZaPotvrdu::MAKS_POKUSAJA - $pokusaji) . '.',
            ], 422);
        }

        $korisnik = Korisnik::where('email', $zahtev->mejl)->first();

        if (!$korisnik) {
            return response()->json(['message' => 'Korisnik nije pronađen.'], 404);
        }

        DB::table('verifikacioni_kodovi')->where('email', $zahtev->mejl)->delete();

        $korisnik->azurirajKorisnika(['datum_verifikacije' => Carbon::now()]);

        // Kod je ipak stigao, pa zahtev za ručnu verifikaciju više nije potreban.
        if ($korisnik->rucna_verifikacija_zatrazena) {
            $korisnik->forceFill(['rucna_verifikacija_zatrazena' => null])->save();
        }

        $statusVerifikacije = $korisnik->statusVerifikacije();

        if (!$statusVerifikacije['verifikovan']) {
            return response()->json(['message' => 'Greška pri verifikaciji.'], 500);
        }

        $korisnik->zabeleziAkcijuKorisnika('Verifikacija', 'Korisnik je uspesno verifikovan.');

        return response()->json($statusVerifikacije, 200);
    }

    /**
     * Zahtev za ručnu verifikaciju, kada kod ne stiže mejlom. Administrator ga
     * vidi na stranici korisnika i odobrava.
     */
    public function zatraziRucnuVerifikaciju(Request $zahtev)
    {
        /** @var \App\Models\Korisnik $korisnik */
        $korisnik = $zahtev->user();

        if ($korisnik->jeObrisan()) {
            abort(404);
        }

        if (!$korisnik->rucna_verifikacija_zatrazena) {
            $korisnik->forceFill(['rucna_verifikacija_zatrazena' => Carbon::now()])->save();
            $korisnik->zabeleziAkcijuKorisnika('Verifikacija', 'Zatražena ručna verifikacija.');
        }

        return response()->json([
            'message' => 'Zahtev je poslat. Administrator će ga pregledati.',
            'rucna_verifikacija_zatrazena' => $korisnik->rucna_verifikacija_zatrazena->toIso8601String(),
        ], 200);
    }

    public function prijaviProblem(Request $zahtev){
        if(Auth::check()){
            $prijavljenKorisnik = Auth::user();
            $opisPrijave = $zahtev->input('opisPrijave');

            Mail::to('jankopetkovic@pmf-arhiv.com')->send(new PrijaviProblem($prijavljenKorisnik->email, $opisPrijave));

            return response()->json(['message' => 'Email sent successfully!']);
        } else {
            return response()->json([
                'message' => 'Korisnik nije prijavljen',
            ], 401);
        }
    }

    public function prijava(Request $zahtev){
        $zahtev->validate([
            'email' => 'required|email',
            'sifra' => 'required|string'
        ]);

        $korisnik = Korisnik::where('email', $zahtev->email)->first();

        // Administrator je odobrio reset, a prijava stiže iz pregledača koji je
        // poslao zahtev: umesto stare šifre traži se nova.
        if ($korisnik && $korisnik->imaOdobrenReset($zahtev->cookie(Korisnik::KOLACIC_RESETA))) {
            return response()->json([
                'potrebnaNovaSifra' => true,
                'message' => 'Administrator je odobrio reset šifre. Postavite novu šifru.',
            ], 200);
        }

        if (!$korisnik || !Hash::check($zahtev->sifra, $korisnik->sifra)) {
            return response()->json(['greska' => 'Nevalidni kredencijali'], 401);
        }

        // Vlasnik zna šifru, pa otvoren zahtev za reset više nije potreban.
        $korisnik->ponistiRucniReset();

        Auth::login($korisnik);
        $zahtev->session()->regenerate();
        PoslatiMaterijal::preuzmiIzSesije($zahtev, $korisnik);
        $korisnik->zabeleziAkcijuKorisnika('Prijavljivanje');
        return response()->json($korisnik, 201);
    }

    /**
     * Kod za reset ne stiže mejlom: zahtev ide administratoru. Kada ga odobri,
     * pri sledećoj prijavi iz ovog pregledača korisnik postavlja novu šifru.
     */
    public function zatraziRucniReset(Request $zahtev)
    {
        $zahtev->validate(['email' => 'required|email']);

        $kljucOgranicenja = 'rucni-reset:' . Str::lower($zahtev->email) . '|' . $zahtev->ip();

        if (RateLimiter::tooManyAttempts($kljucOgranicenja, 3)) {
            return response()->json([
                'message' => 'Previše zahteva. Pokušajte ponovo za ' .
                    ceil(RateLimiter::availableIn($kljucOgranicenja) / 60) . ' minuta.',
            ], 429);
        }

        RateLimiter::hit($kljucOgranicenja, 3600);

        // Isti odgovor bez obzira da li nalog postoji (sprečava enumeraciju korisnika).
        $odgovor = response()->json([
            'message' => 'Ako nalog postoji, zahtev je poslat administratoru.',
        ], 200);

        $korisnik = Korisnik::where('email', $zahtev->email)->whereNull('datum_brisanja_naloga')->first();

        if ($korisnik) {
            $token = $korisnik->zatraziRucniReset();
            $korisnik->zabeleziAkcijuKorisnika('Reset šifre', 'Zatražen reset šifre preko administratora.');
            $odgovor->withCookie(cookie(Korisnik::KOLACIC_RESETA, $token, 60 * 24 * 14));
        }

        return $odgovor;
    }

    /**
     * Postavljanje nove šifre posle odobrenja administratora, iz pregledača
     * koji je poslao zahtev. Na uspeh korisnik je odmah prijavljen.
     */
    public function postaviSifruPosleOdobrenja(Request $zahtev)
    {
        $zahtev->validate([
            'email' => 'required|email',
            'sifra' => 'required|string|min:6|confirmed:sifra_potvrda',
        ]);

        $korisnik = Korisnik::where('email', $zahtev->email)->first();

        if (!$korisnik || !$korisnik->imaOdobrenReset($zahtev->cookie(Korisnik::KOLACIC_RESETA))) {
            return response()->json(['message' => 'Zahtev za reset nije odobren ili je istekao.'], 422);
        }

        $korisnik->sifra = Hash::make($zahtev->sifra);
        $korisnik->save();
        $korisnik->ponistiRucniReset();
        DB::table('password_reset_tokens')->where('email', $korisnik->email)->delete();

        $korisnik->zabeleziAkcijuKorisnika('Reset šifre', 'Nova šifra postavljena posle odobrenja administratora.');

        Auth::login($korisnik);
        $zahtev->session()->regenerate();

        return response()->json($korisnik, 201)->withoutCookie(Korisnik::KOLACIC_RESETA);
    }
    
    public function zatraziResetSifre(Request $zahtev)
    {
        $zahtev->validate(['email' => 'required|email']);

        // Ogranicenje na 5 zahteva na sat po mejlu, sa bilo koje IP adrese, da se
        // sanduce ne moze zatrpati kodovima.
        $kljucOgranicenja = 'reset-kod:' . Str::lower($zahtev->email);

        if (RateLimiter::tooManyAttempts($kljucOgranicenja, 5)) {
            return response()->json([
                'message' => 'Previše zahteva. Pokušajte ponovo za ' .
                    ceil(RateLimiter::availableIn($kljucOgranicenja) / 60) . ' minuta.',
            ], 429);
        }

        // Najvise jedan kod u minutu. Proverava se pre trazenja naloga, pa je
        // odgovor isti i kada nalog ne postoji.
        $kljucPauze = 'reset-pauza:' . Str::lower($zahtev->email);
        $pauza = KodZaPotvrdu::PAUZA_SEKUNDI;

        if (!Cache::add($kljucPauze, Carbon::now()->addSeconds($pauza)->timestamp, $pauza)) {
            $sekundi = max(1, (int) Cache::get($kljucPauze) - Carbon::now()->timestamp);

            return response()->json([
                'message' => "Ako nalog postoji, kod je već poslat. Novi možete zatražiti za {$sekundi} s.",
            ], 200);
        }

        RateLimiter::hit($kljucOgranicenja, 3600);

        $korisnik = Korisnik::where('email', $zahtev->email)->first();

        // Uvek vraćamo isti odgovor bez obzira da li korisnik postoji (sprečava enumeraciju korisnika)
        if (!$korisnik) {
            return response()->json(['message' => 'Ako nalog postoji, kod je poslat.'], 200);
        }

        // Brisanje svih starih kodova za ovaj email
        DB::table('password_reset_tokens')->where('email', $zahtev->email)->delete();

        $kod = KodZaPotvrdu::generisi();

        DB::table('password_reset_tokens')->insert([
            'email' => $zahtev->email,
            'token' => KodZaPotvrdu::hesiraj($kod),
            'pokusaji' => 0,
            'potvrdjen' => false,
            'created_at' => Carbon::now(),
        ]);

        try {
            Mail::to($zahtev->email)->send(new ResetSifre($zahtev->email, $kod));
            Log::info('Reset kod predat SMTP serveru', ['email' => $zahtev->email]);
        } catch (\Exception $e) {
            Log::error('Neuspelo slanje reset koda', [
                'email' => $zahtev->email,
                'greska' => $e->getMessage(),
            ]);

            // Kod koji nije otisao ne vazi, a novi sme odmah da se zatrazi.
            DB::table('password_reset_tokens')->where('email', $zahtev->email)->delete();
            Cache::forget($kljucPauze);

            return response()->json(['message' => 'Greška pri slanju emaila.'], 500);
        }

        return response()->json(['message' => 'Ako nalog postoji, kod je poslat.'], 200);
    }

    /**
     * Drugi korak: korisnik unosi kod iz mejla. Na uspeh dobija jednokratni
     * token kojim sme da postavi novu sifru, pa kod ne putuje dalje.
     */
    public function potvrdiKodZaReset(Request $zahtev)
    {
        $zahtev->validate([
            'email' => 'required|email',
            'kod' => 'required|string',
        ]);

        $kljucOgranicenja = 'reset-provera:' . $zahtev->ip();

        if (RateLimiter::tooManyAttempts($kljucOgranicenja, 20)) {
            return response()->json(['message' => 'Previše pokušaja. Sačekajte malo.'], 429);
        }

        RateLimiter::hit($kljucOgranicenja, 600);

        $zapis = DB::table('password_reset_tokens')->where('email', $zahtev->email)->first();

        if (!$zapis || $zapis->potvrdjen) {
            return response()->json(['message' => 'Kod nije validan.'], 422);
        }

        if (Carbon::parse($zapis->created_at)->addMinutes(KodZaPotvrdu::TRAJANJE_MINUTA)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $zahtev->email)->delete();

            return response()->json(['message' => 'Kod je istekao. Zatražite novi.'], 422);
        }

        if (!KodZaPotvrdu::odgovara($zapis->token, KodZaPotvrdu::normalizuj($zahtev->kod))) {
            $pokusaji = $zapis->pokusaji + 1;

            if ($pokusaji >= KodZaPotvrdu::MAKS_POKUSAJA) {
                DB::table('password_reset_tokens')->where('email', $zahtev->email)->delete();
                Log::warning('Reset kod poništen zbog previše pogrešnih unosa', [
                    'email' => $zahtev->email,
                ]);

                return response()->json([
                    'message' => 'Previše pogrešnih pokušaja. Zatražite novi kod.',
                ], 422);
            }

            DB::table('password_reset_tokens')
                ->where('email', $zahtev->email)
                ->update(['pokusaji' => $pokusaji]);

            return response()->json([
                'message' => 'Kod nije tačan. Preostalo pokušaja: ' .
                    (KodZaPotvrdu::MAKS_POKUSAJA - $pokusaji) . '.',
            ], 422);
        }

        // Kod je potrosen: zamenjuje ga jednokratni token za poslednji korak.
        $token = Str::random(64);

        DB::table('password_reset_tokens')
            ->where('email', $zahtev->email)
            ->update([
                'token' => hash('sha256', $token),
                'pokusaji' => 0,
                'potvrdjen' => true,
                'created_at' => Carbon::now(),
            ]);

        return response()->json(['token' => $token], 200);
    }

    public function resetujSifru(Request $zahtev)
    {
        $zahtev->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'sifra' => 'required|string|min:6|confirmed:sifra_potvrda',
        ]);

        $zapis = DB::table('password_reset_tokens')
            ->where('email', $zahtev->email)
            ->first();

        if (!$zapis || !$zapis->potvrdjen || !hash_equals($zapis->token, hash('sha256', $zahtev->token))) {
            return response()->json(['message' => 'Token nije validan.'], 422);
        }

        if (Carbon::parse($zapis->created_at)->addMinutes(KodZaPotvrdu::TRAJANJE_MINUTA)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $zahtev->email)->delete();
            return response()->json(['message' => 'Isteklo je vreme. Zatražite novi kod.'], 422);
        }

        $korisnik = Korisnik::where('email', $zahtev->email)->first();

        if (!$korisnik) {
            return response()->json(['message' => 'Korisnik nije pronađen.'], 404);
        }

        $korisnik->sifra = Hash::make($zahtev->sifra);
        $korisnik->save();
        // Kod je ipak stigao, pa zahtev administratoru više nije potreban.
        $korisnik->ponistiRucniReset();

        DB::table('password_reset_tokens')->where('email', $zahtev->email)->delete();

        $korisnik->zabeleziAkcijuKorisnika('Reset šifre', 'Korisnik je resetovao šifru.');

        return response()->json(['message' => 'Šifra je uspešno promenjena.'], 200);
    }

    public function odjava(Request $zahtev){
        $zahtev->user()->zabeleziAkcijuKorisnika('Odjavljivanje');
        Auth::logout();

        $zahtev->session()->invalidate();
        $zahtev->session()->regenerateToken();

        return redirect()->route('home');
    }
}
