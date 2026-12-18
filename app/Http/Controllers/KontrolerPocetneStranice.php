<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

use App\Models\Departman;
use App\Models\NivoStudija;
use App\Models\TipMaterijala;
use App\Models\Materijal;
use App\Services\IspitniRok;

class KontrolerPocetneStranice extends Controller
{
    public function index(IspitniRok $ispitniRok)
    {
        $podaci = Departman::zaZaglavlje();

        $departmani = Departman::all();
        $nivoiStudija = NivoStudija::all();
        $tipoviMaterijala = TipMaterijala::all();
        $filteri = [
            'poStranici' => 30,
            'kolonaSortiranja' => 'datum_dodavanja',
            'pravacSortiranja' => 'desc',
        ];

        if (Auth::check()) {
            $prijavljenKorisnik = Auth::user();
            $filteri['smer_id'] = $prijavljenKorisnik->smerovi->pluck('smer_id')->toArray();
        }

        $materijali = Materijal::filtriraj($filteri);

        return Inertia::render('Home', [
            'smerovi' => $podaci,
            'dostupniDepartmani' => $departmani,
            'dostupniNivoiStudija' => $nivoiStudija,
            'dostupniTipoviMaterijala' => $tipoviMaterijala,
            'dostupniMaterijali' => $materijali,
            'ispitniRok' => $ispitniRok->zaPocetnu(),
        ]);
    }

    
}
