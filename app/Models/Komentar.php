<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Komentar extends Model
{
    protected $table = 'komentar';
    protected $primaryKey = 'komentar_id';
    public $timestamps = false;

    protected $fillable = ['predmet_id', 'materijal_id', 'korisnik_id', 'telo', 'datum'];

    protected $casts = ['datum' => 'datetime'];

    public function korisnik()
    {
        return $this->belongsTo(Korisnik::class, 'korisnik_id', 'korisnik_id');
    }

    /** Briše autor ili Admin. */
    public function mozeObrisati(?Korisnik $korisnik): bool
    {
        return $korisnik !== null
            && ((int) $korisnik->korisnik_id === (int) $this->korisnik_id || $korisnik->uloga === 'Admin');
    }

    /** Mejl autora se ne šalje: komentare čitaju i neprijavljeni. */
    public function zaPrikaz(?Korisnik $korisnik): array
    {
        $autor = trim(($this->korisnik->ime ?? '') . ' ' . ($this->korisnik->prezime ?? ''));

        return [
            'komentar_id' => $this->komentar_id,
            'telo' => $this->telo,
            'autor' => $autor !== '' ? $autor : 'Korisnik',
            'datum' => $this->datum?->format('d.m.Y H:i'),
            'moze_obrisati' => $this->mozeObrisati($korisnik),
        ];
    }
}
