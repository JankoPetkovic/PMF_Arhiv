<?php

namespace App\Providers;

use App\Models\Departman;
use App\Models\Korisnik;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Inertia::share([
            'flash' => function () {
                return [
                    'success' => session('success'),
                    'error' => session('error'),
                ];
            },
            'auth' => function(){
                /** @var \App\Models\Korisnik $prijavljenKorisnik */
                $prijavljenKorisnik = Auth::user();
                if($prijavljenKorisnik)
                    return $prijavljenKorisnik->prikaziKorisnika();
                else 
                    return null;
            },
            'ulogovanKorisnik' => function(){
                /** @var \App\Models\Korisnik $prijavljenKorisnik */
                $prijavljenKorisnik = Auth::user();
                if($prijavljenKorisnik)
                    return $prijavljenKorisnik->prikaziKorisnika();
                else
                    return null;
            },
            'sajt' => fn() => config('sajt'),
            'donacijeUkljucene' => fn() => \App\Http\Controllers\KontrolerDonacija::ukljucene(),
            // Početna iste podatke već dobija kao prop `smerovi`.
            'departmaniZaglavlja' => fn() => request()->routeIs('home') ? null : Departman::zaZaglavlje(),
        ]);
    }
}
