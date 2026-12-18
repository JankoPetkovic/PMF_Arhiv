<?php

namespace App\Http\Controllers;

use App\Services\PeriodicniZadaci;
use Illuminate\Http\Response;

/** Cron preko URL-a sa hosting panela: GET /cron/{kljuc}, na svakih 5 minuta. */
class KontrolerCrona extends Controller
{
    public function pokreni(string $kljuc, PeriodicniZadaci $zadaci): Response
    {
        $pravi = config('services.cron.kljuc');
        abort_unless(is_string($pravi) && strlen($pravi) >= 20 && hash_equals($pravi, $kljuc), 404);

        // Panel može da prekine vezu pre kraja; posao se svejedno završava.
        ignore_user_abort(true);
        set_time_limit(120);

        return response(implode("\n", $zadaci->pokreni()) . "\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }
}
