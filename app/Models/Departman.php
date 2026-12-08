<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Collection;

class Departman extends Model
{
    use HasFactory;

    protected $table = 'departman';

    protected $primaryKey = 'departman_id';

    public $timestamps = false;

    protected $fillable = ['naziv'];

    public function smerovi(): HasMany
    {
        return $this->hasMany(Smer::class, 'departman_id', 'departman_id');
    }

    /**
     * Departmani sa smerovima po nivou studija i njihovim predmetima, za jezičke u zaglavlju.
     * Najnoviji programi (najveća godina u zagradi) su prvi, stari bez godine na kraju.
     */
    public static function zaZaglavlje(): Collection
    {
        return self::with(['smerovi.nivoStudija', 'smerovi.predmeti'])->get()->map(function ($departman) {
            $poNivou = [];

            // Nivoi ostaju redom (osnovne, master, doktorske).
            $smerovi = $departman->smerovi->sortBy([
                ['nivo_studija_id', 'asc'],
                fn ($a, $b) => Smer::godinaAkreditacije($b->naziv_smera) <=> Smer::godinaAkreditacije($a->naziv_smera),
                ['smer_id', 'asc'],
            ]);

            foreach ($smerovi as $smer) {
                $poNivou[$smer->nivoStudija->nivo_studija][] = [
                    'id' => $smer->smer_id,
                    'naziv' => $smer->naziv_smera,
                    'predmeti' => $smer->predmeti
                        ->sortBy([['godina', 'asc'], ['naziv', 'asc']])
                        ->map(fn ($predmet) => [
                            'id' => $predmet->predmet_id,
                            'naziv' => $predmet->naziv,
                            'godina' => $predmet->godina,
                        ])
                        ->values(),
                ];
            }

            return [
                'departman_naziv' => $departman->naziv,
                'departman_id' => $departman->departman_id,
                'nivo_studija' => $poNivou,
            ];
        });
    }
}
