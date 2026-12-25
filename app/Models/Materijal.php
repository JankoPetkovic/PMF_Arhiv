<?php

namespace App\Models;
use App\Models\Korisnik;
use App\Models\PodtipMaterijala;
use App\Models\Predmet;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Collection;
use App\Exceptions\FajlVecPostoji;
use Carbon\Carbon;

class Materijal extends Model
{
    use SoftDeletes;
    use HasFactory;

    protected $table = 'materijal';

    protected $primaryKey = 'materijal_id';

    public $timestamps = true;
    const CREATED_AT = 'datum_dodavanja';
    const UPDATED_AT = NULL;
    const DELETED_AT = 'datum_brisanja';

    protected $fillable = ['naziv', 'predmet_id','podtip_materijala_id', 'skolska_godina', 'korisnik_id', 'datum_dodavanja', 'otisak'];

    public function podtipMaterijala(){
        return $this->belongsTo(PodTipMaterijala::class, 'podtip_materijala_id', 'podtip_materijala_id');
    }

    public function predmet(){
        return $this->belongsTo(Predmet::class, 'predmet_id', 'predmet_id');
    }

    public function korisnik(){
        return $this->belongsTo(Korisnik::class, 'korisnik_id');
    }

    public function ocene(){
        return $this->hasMany(OcenaMaterijala::class, 'materijal_id', 'materijal_id');
    }

    public function komentari(){
        return $this->hasMany(Komentar::class, 'materijal_id', 'materijal_id');
    }

    public function vratiPutanju(){
        $putanja = $this->predmet->smer->departman->naziv . '/'. 
                   $this->predmet->smer->nivoStudija->nivo_studija . '/'. 
                   $this->predmet->smer->naziv_smera .'/'. 
                   $this->predmet->godina .'._godina/'. 
                   $this->predmet->naziv .'/'. 
                   $this->podtipMaterijala->tip->naziv .'/'. 
                   $this->podtipMaterijala->naziv .'/'.
                   $this->skolska_godina .'/'.
                   $this->materijal_id .'_';
        $putanja = strtolower(str_replace(' ', '_', $putanja));
        $putanja = $putanja . $this->naziv;
        return $putanja;
    }

    /** Isti sadržaj uvek daje isti otisak, bez obzira na naziv fajla. */
    public static function otisakFajla(string $putanja): string
    {
        return hash_file('sha256', $putanja);
    }

    /**
     * Objavljeni materijali sa istim sadržajem. Red čiji fajl ne postoji na disku se preskače,
     * da propao upis ne bi zauvek sprečio da se isti fajl ponovo doda.
     *
     * @param string|list<string> $otisci
     */
    public static function saIstimSadrzajem(string|array $otisci): Collection
    {
        return self::with(['predmet.smer.departman', 'predmet.smer.nivoStudija', 'podtipMaterijala.tip'])
            ->whereIn('otisak', (array) $otisci)
            ->orderBy('materijal_id')
            ->get()
            ->filter(fn (self $materijal) => Storage::disk('public')->exists($materijal->vratiPutanju()))
            ->values();
    }

    /** Objavljeni materijali koji imaju bar još jednu kopiju, grupisani po otisku. */
    public static function grupeDuplikata(): Collection
    {
        $ponovljeni = self::whereNotNull('otisak')->groupBy('otisak')->havingRaw('COUNT(*) > 1')->pluck('otisak')->all();

        return self::saIstimSadrzajem($ponovljeni)->groupBy('otisak')->filter(fn ($grupa) => $grupa->count() > 1);
    }

    /** @throws FajlVecPostoji ako je isti fajl već objavljen na tom predmetu */
    public static function proveriDaNePostoji(string $otisak, int $predmetId): void
    {
        $postojeci = self::saIstimSadrzajem($otisak)->firstWhere('predmet_id', $predmetId);
        if ($postojeci) {
            throw new FajlVecPostoji($postojeci);
        }
    }

    /** Gde se materijal nalazi; za link ka već postojećem fajlu. */
    public function mesto(): array
    {
        return [
            'materijal_id' => $this->materijal_id,
            'naziv' => $this->naziv,
            'predmet_id' => $this->predmet_id,
            'predmet' => $this->predmet->naziv,
            'smer' => $this->predmet->smer->naziv_smera,
            'podtip' => $this->podtipMaterijala->naziv,
            'skolska_godina' => $this->skolska_godina,
        ];
    }

    /**
     * Premesti fizički fajl sa stare putanje na trenutnu (vratiPutanju()).
     * Poziva se posle izmene metapodataka (predmet, podtip, naziv, školska godina)
     * da bi lokacija fajla na disku odgovarala novim vrednostima.
     */
    public function premestiFajlNaNovuPutanju(string $staraPutanja): void
    {
        // Osveži relacije da bi nova putanja koristila novousnimljene predmet/podtip.
        $this->load([
            'predmet.smer.departman',
            'predmet.smer.nivoStudija',
            'podtipMaterijala.tip',
        ]);

        $novaPutanja = $this->vratiPutanju();

        if ($staraPutanja === $novaPutanja) {
            return;
        }

        $disk = Storage::disk('public');

        // Ako original ne postoji, nema šta da se premešta.
        if (!$disk->exists($staraPutanja)) {
            return;
        }

        $noviDirektorijum = dirname($novaPutanja);
        if (!$disk->exists($noviDirektorijum)) {
            $disk->makeDirectory($noviDirektorijum);
        }

        $disk->move($staraPutanja, $novaPutanja);
    }

    // Primena zajedničkih WHERE filtera (koristi i filtriraj i zaEksport).
    private static function primeniFiltere($upit, array $filteri){
        if (!empty($filteri['smer_id'])) {
            $upit->whereHas('predmet', function ($podupit) use ($filteri) {
                $smerovi = is_array($filteri['smer_id'])
                    ? $filteri['smer_id']
                    : [$filteri['smer_id']];

                $podupit->whereIn('smer_id', $smerovi);
            });
        }
        if (!empty($filteri['korisnik_id'])) {
            $upit->where('korisnik_id', $filteri['korisnik_id']);
        }

        if (!empty($filteri['godina'])) {
            $upit->whereHas('predmet', function ($podupit) use ($filteri) {
                $podupit->where('godina', $filteri['godina']);
            });
        }

        if (!empty($filteri['podtip_materijala_id'])) {
            $upit->where('podtip_materijala_id', $filteri['podtip_materijala_id']);
        }

        if (!empty($filteri['tip_materijala_id'])) {
            $upit->whereHas('podtipMaterijala', function ($podupit) use ($filteri) {
                $podupit->where('tip_materijala_id', $filteri['tip_materijala_id']);
            });
        }

        if (!empty($filteri['predmet_id']) && $filteri['predmet_id'] != 0) {
            $upit->where('predmet_id', $filteri['predmet_id']);
        }

        if (!empty($filteri['skolska_godina'])) {
            // Format koji frontend šalje i koji je u bazi: "2023-24" (crtica, 2 cifre).
            // Tolerišemo i unos sa kosom crtom ("2023/24") radi sigurnosti.
            $skolskaGodina = str_replace('/', '-', $filteri['skolska_godina']);
            if (!preg_match('/^\d{4}-\d{2}$/', $skolskaGodina)) {
                throw new \InvalidArgumentException("Format školske godine nije validan (očekivan: npr. 2023-24).");
            }
            $upit->where('skolska_godina', $skolskaGodina);
        }

        if (!empty($filteri['pretraga'])) {
            $upit->where('naziv', 'like', '%' . $filteri['pretraga'] . '%');
        }

        return $upit;
    }

    // Vraća sve materijale koji odgovaraju filterima (bez paginacije) za eksport.
    public static function zaEksport(array $filteri){
        $upit = self::with([
            'predmet.smer.departman',
            'predmet.smer.nivoStudija',
            'podtipMaterijala.tip',
        ]);

        self::primeniFiltere($upit, $filteri);

        return $upit->orderByDesc('materijal_id')->get();
    }

    // Upit sa svim relacijama i zbirovima koje traži zaPrikaz().
    public static function zaPrikazUpit(){
        $upit = self::with([
            'predmet.smer.departman',
            'predmet.smer.nivoStudija',
            'podtipMaterijala.tip',
            'korisnik'
        ])->withAvg('ocene', 'ocena')->withCount(['ocene', 'komentari']);

        // Učitaj samo ocenu trenutnog korisnika (za "moja_ocena"), bez N+1.
        if (Auth::check()) {
            $korisnikId = Auth::id();
            $upit->with(['ocene' => fn($q) => $q->where('korisnik_id', $korisnikId)]);
        }

        return $upit;
    }

    public static function filtriraj(array $filteri){
        $upit = self::zaPrikazUpit();

        self::primeniFiltere($upit, $filteri);

        $kolonaSortiranja = $filteri['kolonaSortiranja'] ?? 'materijal_id';
        $pravacSortiranja = $filteri['pravacSortiranja'] ?? 'desc';
        $poStranici = $filteri['poStranici'] ?? 10;

        if (!in_array($kolonaSortiranja, ['naziv', 'datum_dodavanja', 'materijal_id']) || !in_array($pravacSortiranja, ['asc', 'desc'])) {
            throw new \InvalidArgumentException("Nevalidan parametar za sortiranje.");
        }

        $rezultat = $upit->orderBy($kolonaSortiranja, $pravacSortiranja)->paginate($poStranici);

        $rezultat->getCollection()->transform(fn ($materijal) => $materijal->zaPrikaz());

        return $rezultat;
    }



    // Oblik materijala koji koriste kartica i stranica materijala.
    public function zaPrikaz(): array {
        $materijal = $this;

        return [
            'materijal_id' => $materijal->materijal_id,
            'naziv' => $materijal->naziv,
            'putanja_fajla' => $materijal->vratiPutanju(),
            'skolska_godina' => $materijal->skolska_godina,
            'datum_dodavanja' => Carbon::parse($materijal->datum_dodavanja)->format('d.m.Y'),
            'predmet_id' => $materijal->predmet_id ?? null,
            'predmet' => $materijal->predmet->naziv ?? null,
            'godina' => $materijal->predmet->godina ?? null,
            'smer' => $materijal->predmet->smer ?? null,
            'departman' => $materijal->predmet->smer->departman->naziv ?? null,
            'nivo_studija' => $materijal->predmet->smer->nivoStudija->nivo_studija ?? null,
            'tip' => $materijal->podtipMaterijala->tip->naziv ?? null,
            'podtip' => $materijal->podtipMaterijala->naziv ?? null,
            // Mejl autora ne ide neprijavljenim posetiocima, a obrisan nalog nema mejl.
            'korisnik' => Auth::check() && $materijal->korisnik && !$materijal->korisnik->jeObrisan()
                ? $materijal->korisnik->email
                : null,
            'prosecna_ocena' => $materijal->ocene_avg_ocena !== null ? round((float) $materijal->ocene_avg_ocena, 2) : 0,
            'broj_ocena' => $materijal->ocene_count ?? 0,
            'broj_komentara' => $materijal->komentari_count ?? 0,
            'moja_ocena' => $materijal->relationLoaded('ocene')
                ? ($materijal->ocene->first()->ocena ?? null)
                : null,
        ];
    }

    /** @throws FajlVecPostoji ako je isti fajl već objavljen na tom predmetu */
    public static function kreirajMaterijal($fajl, $departman, $nivoStudija, $smer, $godina, $predmet, $tipMaterijala, $podtipMaterijala, $akademskaGodina, $korisnikId){
        $nazivFajla = $fajl->getClientOriginalName();
        $otisak = self::otisakFajla($fajl->getRealPath());
        self::proveriDaNePostoji($otisak, (int) $predmet['predmet_id']);

        $putanja = "{$departman['naziv']}/{$nivoStudija['nivo_studija']}/{$smer['naziv_smera']}/{$godina['naziv']}/{$predmet['naziv']}/{$tipMaterijala['naziv']}/{$podtipMaterijala['naziv']}/{$akademskaGodina}";
        $putanja = strtolower(preg_replace('/\s+/', '_', $putanja));

        if (!Storage::disk('public')->exists($putanja)) {
            Storage::disk('public')->makeDirectory($putanja);
        }

        $materijal = self::create([
            'naziv' => $nazivFajla,
            'predmet_id' => $predmet['predmet_id'],
            'podtip_materijala_id' => $podtipMaterijala['podtip_materijala_id'],
            'skolska_godina' => $akademskaGodina,
            'korisnik_id' => $korisnikId,
            'otisak' => $otisak,
        ]);

        $imeFajla = $materijal->materijal_id . '_' . $nazivFajla;

        Storage::disk('public')->putFileAs($putanja, $fajl, $imeFajla);

        $materijal->save();

        // Beleženje kreiranja (pokriva i običan upload i Drive import).
        Korisnik::find($korisnikId)?->zabeleziAkcijuKorisnika(
            'Kreiranje',
            "Kreiran materijal: {$materijal->materijal_id}"
        );

        return $materijal->vratiPutanju();
    }

    public static function sacuvajMaterijala($korisnickiMejl, $departman, $nivoStudija, $smer, $godina, $predmet, $tipMaterijala, $podtipMaterijala, $akademskaGodina, $fajl){
        $korisnik = Korisnik::where('email', $korisnickiMejl)->first();

        if (!$korisnik) {
            $korisnik = Korisnik::create(['email' => $korisnickiMejl]);
            $korisnik->verifikuj();

            $putanjaFajla = $fajl->storeAs('temp', $fajl->getClientOriginalName());
            Cache::put('materijal_cekaj_' . $korisnik->korisnik_id, [
                'putanja_fajla' => $putanjaFajla,
                'departman'     => $departman,
                'nivoStudija'   => $nivoStudija,
                'smer'          => $smer,
                'godina'        => $godina,
                'predmet'       => $predmet,
                'tipMaterijala' => $tipMaterijala,
                'podtipMaterijala' => $podtipMaterijala,
                'akademskaGodina'  => $akademskaGodina,
            ], now()->addMinutes(30));

            return response()->json(['message' => 'Potvrdi mejl da bi se fajl objavio.'], 200);
        }

        if (
            $korisnik->datum_verifikacije &&
            $korisnik->datum_verifikacije->gt(now()->subMonths(config('auth.verifikacija_meseci')))
        ) {
            // Isti fajl sme da stoji i na drugom predmetu; onome ko objavljuje se samo kaže gde.
            $naDrugimPredmetima = self::saIstimSadrzajem(self::otisakFajla($fajl->getRealPath()));

            $putanjaKreiranogMaterijala = Materijal::kreirajMaterijal(
                $fajl, $departman, $nivoStudija, $smer, $godina, $predmet, $tipMaterijala, $podtipMaterijala, $akademskaGodina, $korisnik->korisnik_id
            );

            return response()->json([
                'message' => 'Fajl uspešno sačuvan.',
                'putanja' => $putanjaKreiranogMaterijala,
                'na_drugim_predmetima' => $naDrugimPredmetima->map->mesto(),
            ], 200);
        }

        $korisnik->verifikuj();
        $putanjaFajla = $fajl->storeAs('temp', $fajl->getClientOriginalName());
        Cache::put('materijal_cekaj_' . $korisnik->korisnik_id, [
            'putanja_fajla' => $putanjaFajla,
            'departman'     => $departman,
            'nivoStudija'   => $nivoStudija,
            'smer'          => $smer,
            'godina'        => $godina,
            'predmet'       => $predmet,
            'tipMaterijala' => $tipMaterijala,
            'podtipMaterijala' => $podtipMaterijala,
            'akademskaGodina'  => $akademskaGodina,
        ], now()->addMinutes(30));

        return response()->json(['message' => 'Potvrdi mejl da bi se fajl objavio.'], 200);
    }



   
}
