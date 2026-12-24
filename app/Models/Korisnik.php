<?php

namespace App\Models;

use App\Mail\Verifikacija;

use Illuminate\Support\Carbon;
use Illuminate\Http\UploadedFile;
use App\Models\KorisnickaAkcija;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash; 
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Factories\HasFactory;

use App\Models\Smer;
use App\Models\Predmet;
use App\Support\KodZaPotvrdu;

class Korisnik extends Authenticatable
{
    use HasFactory;

    protected $table = 'korisnik';

    protected $primaryKey = 'korisnik_id';

    public $timestamps = false;

    protected $fillable = ['ime', 'prezime','email', 'broj_indeksa','datum_verifikacije', 'sifra', 'godina'];

    protected $hidden = ['sifra', 'reset_sifre_token'];

    /** Koliko dana odobren reset šifre čeka da korisnik postavi novu šifru. */
    public const RESET_ODOBRENJE_VAZI_DANA = 7;

    /** Kolačić koji vezuje zahtev za reset šifre za pregledač iz kog je poslat. */
    public const KOLACIC_RESETA = 'rucni_reset';

    protected $casts = [
        'datum_verifikacije' => 'datetime',
        'rucna_verifikacija_zatrazena' => 'datetime',
        'reset_sifre_zatrazen' => 'datetime',
        'reset_sifre_odobren' => 'datetime',
    ];

    public function smerovi(){
        return $this->belongsToMany(Smer::class, 'smerovi_korisnika', 'korisnik_id', 'smer_id');
    }

    public function predmeti(){
        return $this->belongsToMany(Predmet::class, 'predmeti_korisnika', 'korisnik_id', 'predmet_id');
    }

    public function korisnickeAkcije()
    {
        return $this->hasMany(KorisnickaAkcija::class, 'korisnik_id');
    }

    public function tipUloge()
    {
        return $this->belongsTo(TipUlogeKorisnika::class, 'tip_uloge_korisnika_id', 'id');
    }

    /**
     * Naziv uloge korisnika (npr. "Admin", "Gost"), izveden iz relacije tipUloge.
     * Omogućava korišćenje $korisnik->uloga kroz aplikaciju.
     */
    public function getUlogaAttribute(): ?string
    {
        return $this->tipUloge?->naziv;
    }

    public static function kreirajKorisnika($podaci){
        $korisnik = self::create([
            'ime' => $podaci['ime'],
            'prezime' => $podaci['prezime'],
            // Ne trazi se pri registraciji, a kolona ne prima null.
            'broj_indeksa' => '',
            'email' => $podaci['email'],
            'datum_verifikacije' => null,
            'sifra' => Hash::make($podaci['sifra']),
            'godina' => $podaci['godina'] ?? 1,
        ]);

        if (!empty($podaci['smerovi'])) {
            $korisnik->smerovi()->sync($podaci['smerovi']);
        }

        if (!empty($podaci['predmeti'])) {
            $korisnik->predmeti()->sync($podaci['predmeti']); 
        }

        return $korisnik;
    }

    public function prikaziKorisnika(){
        $this->loadMissing(['smerovi.departman', 'smerovi.nivoStudija']);

        $podaciKorisnika = [
            'korisnik_id' => $this->korisnik_id,
            'ime' => $this->ime,
            'prezime' => $this->prezime,
            'broj_indeksa' => $this ->broj_indeksa,
            'korisnicki_email' => $this->email,
            'status_verifikacije' => $this->statusVerifikacije(),
            'rucna_verifikacija_zatrazena' => $this->rucna_verifikacija_zatrazena?->toIso8601String(),
            'smerovi_korisnika' => $this->smerovi->map(function ($smer) {
                    return [
                        'smer_id' => $smer->smer_id,
                        'naziv_smera' => $smer->naziv_smera,
                        'departman_id' => $smer->departman_id,
                        'departman' => $smer->departman->naziv,
                        'nivo_studija_id' => $smer->nivo_studija_id,
                        'nivo_studija' => $smer->nivoStudija->nivo_studija,
                    ];
                })->toArray(),
                'predmeti_korisnika' => $this->predmeti->map(function ($predmet) {
                    return [
                        'predmet_id' => $predmet->predmet_id,
                        'naziv' => $predmet->naziv,
                    ];
                })->toArray(),
            'godina' => $this->godina,
            'uloga' => $this->tipUloge->naziv,
        ];

        return $podaciKorisnika;
    }

    public function azurirajKorisnika($podaci) {
        if (!empty($podaci['sifra'])) {
            $podaci['sifra'] = Hash::make($podaci['sifra']);
        }

        $updatePodaci = array_filter($podaci, function($vrednost, $kljuc) {
            $dozvoljeno = ['ime', 'prezime', 'broj_indeksa', 'email', 'datum_verifikacije', 'godina', 'sifra'];
            return in_array($kljuc, $dozvoljeno) && $vrednost !== null;
        }, ARRAY_FILTER_USE_BOTH);

        $this->update($updatePodaci);

        if (isset($podaci['izabraniSmerovi'])) {
            $this->smerovi()->sync($podaci['izabraniSmerovi']);
        }
    }

    public function statusVerifikacije()
    {
        $trajanje = (int) env('VERIFIKACIJA_TRAJANJE_MESECI', 1);

        if (!$this->datum_verifikacije) {
            return [
                'verifikovan' => false,
                'statusVerifikacije' => false,
            ];
        }

        $datumVerifikacije = $this->datum_verifikacije;
        $istekVerifikacije = $datumVerifikacije->copy()->addMonths($trajanje);
        if ($datumVerifikacije->gte(now()->subMonths($trajanje))) {
            return [
                'verifikovan' => true,
                'statusVerifikacije' => $istekVerifikacije->format('d.m.Y'),
            ];
        }

        return [
            'verifikovan' => false,
            'statusVerifikacije' => $istekVerifikacije->format('d.m.Y'),
        ];
    }


    /**
     * Salje sestocifreni kod umesto potpisanog linka. Vraca true ako je poslat,
     * false ako mejl nije uspeo da ode, a null ako je kod za tu adresu vec
     * poslat u poslednjem minutu.
     */
    public function posaljiVerifikaciju(): ?bool
    {
        $pauza = KodZaPotvrdu::PAUZA_SEKUNDI;
        if (!Cache::add($this->kljucPauzeKoda(), Carbon::now()->addSeconds($pauza)->timestamp, $pauza)) {
            return null;
        }

        $kod = KodZaPotvrdu::generisi();

        DB::table('verifikacioni_kodovi')->updateOrInsert(
            ['email' => $this->email],
            [
                'kod' => KodZaPotvrdu::hesiraj($kod),
                'pokusaji' => 0,
                'created_at' => Carbon::now(),
            ]
        );

        try {
            Mail::to($this->email)->send(new Verifikacija($this->email, $kod));
            Log::info('Verifikacioni kod predat SMTP serveru', ['email' => $this->email]);

            return true;
        } catch (\Exception $e) {
            Log::error('Neuspelo slanje verifikacionog koda', [
                'email' => $this->email,
                'greska' => $e->getMessage(),
            ]);

            // Kod koji nije otisao ne vazi, a novi sme odmah da se zatrazi.
            DB::table('verifikacioni_kodovi')->where('email', $this->email)->delete();
            Cache::forget($this->kljucPauzeKoda());

            return false;
        }
    }

    private function kljucPauzeKoda(): string
    {
        return 'verifikacija-pauza:' . \Illuminate\Support\Str::lower($this->email);
    }

    public function sekundiDoNovogKoda(): int
    {
        return max(1, (int) Cache::get($this->kljucPauzeKoda()) - Carbon::now()->timestamp);
    }

    public function imaVazeciKod(): bool
    {
        return DB::table('verifikacioni_kodovi')->where('email', $this->email)
            ->where('created_at', '>', Carbon::now()->subMinutes(KodZaPotvrdu::TRAJANJE_MINUTA))
            ->exists();
    }

    /**
     * Verifikacija bez koda, kada je administrator odobri. Briše i otvoren zahtev.
     */
    public function verifikujRucno(): void
    {
        $this->forceFill([
            'datum_verifikacije' => Carbon::now(),
            'rucna_verifikacija_zatrazena' => null,
        ])->save();
    }

    /**
     * Novi zahtev za reset šifre preko administratora. Vraća token koji ide u
     * kolačić pregledača; u bazi ostaje samo heš. Novi zahtev poništava i
     * ranije odobrenje, pa administrator mora ponovo da odobri.
     */
    public function zatraziRucniReset(): string
    {
        $token = \Illuminate\Support\Str::random(40);

        $this->forceFill([
            'reset_sifre_zatrazen' => Carbon::now(),
            'reset_sifre_odobren' => null,
            'reset_sifre_token' => hash('sha256', $token),
        ])->save();

        return $token;
    }

    /**
     * Administrator je odobrio reset, odobrenje nije isteklo, a token iz
     * kolačića odgovara zahtevu.
     */
    public function imaOdobrenReset(?string $token): bool
    {
        return $token
            && $this->reset_sifre_token
            && $this->reset_sifre_odobren
            && $this->reset_sifre_odobren->gt(Carbon::now()->subDays(self::RESET_ODOBRENJE_VAZI_DANA))
            && hash_equals($this->reset_sifre_token, hash('sha256', $token));
    }

    public function ponistiRucniReset(): void
    {
        if ($this->reset_sifre_zatrazen || $this->reset_sifre_odobren || $this->reset_sifre_token) {
            $this->forceFill([
                'reset_sifre_zatrazen' => null,
                'reset_sifre_odobren' => null,
                'reset_sifre_token' => null,
            ])->save();
        }
    }

    public function zabeleziAkcijuKorisnika($tipAkcije, $poruka = null)
    {
        return KorisnickaAkcija::zabeleziAkciju($this->korisnik_id, $tipAkcije, $poruka);
    }

    public function jeObrisan(): bool
    {
        return $this->datum_brisanja_naloga !== null;
    }

    /**
     * Brisanje naloga na zahtev korisnika. Red ostaje (inače bi baza obrisala i sve
     * njegove materijale), ali se brišu svi lični podaci, komentari, prijave problema,
     * dnevnik radnji i kodovi. Materijali i ocene ostaju u arhivu bez imena autora.
     */
    public function obrisiNalog(): void
    {
        DB::transaction(function () {
            $stariMejl = $this->email;

            Komentar::where('korisnik_id', $this->korisnik_id)->delete();
            Problem::where('korisnik_id', $this->korisnik_id)->delete();
            KorisnickaAkcija::where('korisnik_id', $this->korisnik_id)->delete();
            $this->smerovi()->detach();
            $this->predmeti()->detach();
            DB::table('password_reset_tokens')->where('email', $stariMejl)->delete();
            DB::table('verifikacioni_kodovi')->where('email', $stariMejl)->delete();

            $this->forceFill([
                'ime' => 'Obrisan',
                'prezime' => 'korisnik',
                'email' => "obrisan-{$this->korisnik_id}@obrisan.invalid",
                'broj_indeksa' => '',
                'sifra' => Hash::make(\Illuminate\Support\Str::random(40)),
                'datum_verifikacije' => null,
                'tip_uloge_korisnika_id' => TipUlogeKorisnika::where('naziv', 'Gost')->value('id') ?? $this->tip_uloge_korisnika_id,
                'datum_brisanja_naloga' => now(),
                'rucna_verifikacija_zatrazena' => null,
                'reset_sifre_zatrazen' => null,
                'reset_sifre_odobren' => null,
                'reset_sifre_token' => null,
            ])->save();
        });
    }
}
