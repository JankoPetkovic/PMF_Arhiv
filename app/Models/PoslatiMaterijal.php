<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/** Materijal koji čeka odobrenje admina: fajl na privatnom disku ili veza ka Drive folderu. */
class PoslatiMaterijal extends Model
{
    /** Ključ u sesiji: šta je poslato bez naloga, da se poveže sa nalogom ako se posle napravi. */
    private const SESIJA = 'poslati_materijali';

    protected $table = 'poslati_materijal';
    protected $primaryKey = 'poslati_materijal_id';

    const CREATED_AT = 'poslato';
    const UPDATED_AT = null;

    protected $guarded = ['poslati_materijal_id'];

    protected $casts = ['poslato' => 'datetime'];

    public function smer()
    {
        return $this->belongsTo(Smer::class, 'smer_id', 'smer_id');
    }

    public function predmet()
    {
        return $this->belongsTo(Predmet::class, 'predmet_id', 'predmet_id');
    }

    public function podtipMaterijala()
    {
        return $this->belongsTo(PodtipMaterijala::class, 'podtip_materijala_id', 'podtip_materijala_id');
    }

    public function korisnik()
    {
        return $this->belongsTo(Korisnik::class, 'korisnik_id', 'korisnik_id');
    }

    public static function zapamtiUSesiji(Request $zahtev, self $poslati): void
    {
        $zahtev->session()->push(self::SESIJA, $poslati->poslati_materijal_id);
    }

    /** Ono što je poslato pre registracije ili prijave pripada tom nalogu. */
    public static function preuzmiIzSesije(Request $zahtev, Korisnik $korisnik): void
    {
        $poslati = $zahtev->session()->pull(self::SESIJA, []);
        if ($poslati) {
            self::whereKey($poslati)->whereNull('korisnik_id')->update(['korisnik_id' => $korisnik->korisnik_id]);
        }
    }

    /**
     * Objavljuje fajl u arhivu sa podacima koje je admin potvrdio, pa briše red i privatnu kopiju.
     * Materijal gosta se vodi na nalogu admina, kao i kod uvoza sa Drive-a.
     */
    public function objavi(array $podaci, Korisnik $admin): void
    {
        $predmet = Predmet::with(['smer.departman', 'smer.nivoStudija'])->findOrFail($podaci['predmet_id']);
        $podtip = PodtipMaterijala::with('tip')->findOrFail($podaci['podtip_materijala_id']);
        $smer = $predmet->smer;

        $putanja = Materijal::kreirajMaterijal(
            new UploadedFile(Storage::disk('local')->path($this->putanja), $podaci['naziv'], $this->vrsta_fajla, null, true),
            ['naziv' => $smer->departman->naziv],
            ['nivo_studija' => $smer->nivoStudija->nivo_studija],
            ['naziv_smera' => $smer->naziv_smera],
            ['naziv' => $predmet->godina . '. Godina'],
            ['predmet_id' => $predmet->predmet_id, 'naziv' => $predmet->naziv],
            ['naziv' => $podtip->tip->naziv],
            ['podtip_materijala_id' => $podtip->podtip_materijala_id, 'naziv' => $podtip->naziv],
            $podaci['skolska_godina'],
            $this->korisnik_id ?? $admin->korisnik_id
        );

        // Disk ne baca izuzetak kad upis ne uspe; privatna kopija se briše tek kad javna postoji.
        if (!Storage::disk('public')->exists($putanja)) {
            throw new \RuntimeException('Fajl nije upisan na javni disk.');
        }

        $this->ukloni();
    }

    public function ukloni(): void
    {
        $this->delete();
        if ($this->putanja) {
            Storage::disk('local')->delete($this->putanja);
        }
    }
}
