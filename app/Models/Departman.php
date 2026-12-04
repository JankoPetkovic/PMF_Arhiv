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

    /** Departmani sa smerovima po nivou studija i njihovim predmetima, za jezičke u zaglavlju. */
    public static function zaZaglavlje(): Collection
    {
        return self::with(['smerovi.nivoStudija', 'smerovi.predmeti'])->get()->map(function ($departman) {
            $poNivou = [];

            foreach ($departman->smerovi as $smer) {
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
