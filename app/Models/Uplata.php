<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Uplata extends Model
{
    protected $table = 'uplata';
    protected $primaryKey = 'uplata_id';

    protected $fillable = ['iznos', 'datum', 'darodavac', 'korisnik_id'];

    protected $casts = ['datum' => 'date:Y-m-d', 'iznos' => 'integer'];

    public function scopeOveGodine($upit)
    {
        return $upit->whereYear('datum', now()->year);
    }

    /** Stanje godišnjeg cilja za stranicu /podrzi. */
    public static function stanjeCilja(): array
    {
        $godina = now()->year;

        return [
            'godina' => $godina,
            'cilj' => max(1, (int) config('donacije.cilj')),
            'prikupljeno' => (int) self::oveGodine()->sum('iznos'),
            'broj_uplata' => self::oveGodine()->count(),
            'poslednje' => self::oveGodine()
                ->orderByDesc('datum')->orderByDesc('uplata_id')
                ->limit(8)
                ->get(['uplata_id', 'iznos', 'datum', 'darodavac']),
        ];
    }
}
