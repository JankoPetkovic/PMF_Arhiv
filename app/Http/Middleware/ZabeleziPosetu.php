<?php

namespace App\Http\Middleware;

use App\Models\Poseta;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Beleži prikaz stranice posle slanja odgovora, da ne usporava sajt.
 * Broje se samo GET stranice (prvo otvaranje i Inertia prelazi), ne JSON pozivi,
 * delimična osvežavanja, prefetch, botovi ni stranica /analitika.
 */
class ZabeleziPosetu
{
    public function handle(Request $zahtev, Closure $sledeci): Response
    {
        return $sledeci($zahtev);
    }

    public function terminate(Request $zahtev, Response $odgovor): void
    {
        if (!$zahtev->isMethod('GET') || $odgovor->getStatusCode() !== 200) {
            return;
        }

        $inertia = $zahtev->headers->has('X-Inertia');
        if (!$inertia && ($zahtev->ajax() || $zahtev->expectsJson())) {
            return;
        }
        if ($zahtev->headers->has('X-Inertia-Partial-Data') || $zahtev->headers->get('Purpose') === 'prefetch') {
            return;
        }
        if ($zahtev->is('analitika', 'up')) {
            return;
        }
        // Samo HTML odgovori (Inertia vraća JSON stranice, i to se broji).
        $tip = (string) $odgovor->headers->get('Content-Type');
        if (!$inertia && !str_contains($tip, 'text/html')) {
            return;
        }

        try {
            Poseta::zabelezi($zahtev);
        } catch (\Throwable $greska) {
            // Analitika nikad ne sme da obori sajt.
            Log::warning('Poseta nije zabeležena: ' . $greska->getMessage());
        }
    }
}
