<?php

namespace App\Models;

use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class Poseta extends Model
{
    use MassPrunable;

    // Posete i preuzimanja se čuvaju godinu dana (koliko pokriva najduži period na /analitika).
    public const CUVA_SE_DANA = 365;

    protected $table = 'poseta';
    protected $primaryKey = 'poseta_id';
    public $timestamps = false;

    protected $fillable = ['vrsta', 'datum', 'vreme', 'putanja', 'materijal_id', 'posetilac', 'korisnik_id', 'izvor', 'uredjaj'];

    /** Šta briše `php artisan model:prune` (zakazano svaki dan u routes/console.php). */
    public function prunable()
    {
        return static::where('datum', '<', now()->subDays(self::CUVA_SE_DANA)->toDateString());
    }

    private const BOTOVI = '/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|headless|lighthouse|monitor/i';

    public static function jeBot(Request $zahtev): bool
    {
        $agent = (string) $zahtev->userAgent();
        return $agent === '' || preg_match(self::BOTOVI, $agent) === 1;
    }

    public static function zabelezi(Request $zahtev, string $vrsta = 'stranica', ?int $materijalId = null): void
    {
        if (self::jeBot($zahtev)) {
            return;
        }

        $agent = (string) $zahtev->userAgent();
        $danas = now()->toDateString();

        // Isti uređaj istog dana daje isti otisak; sutra je drugi, pa se posetilac ne prati kroz dane.
        $posetilac = substr(hash_hmac('sha256', $danas . '|' . $zahtev->ip() . '|' . $agent, (string) config('app.key')), 0, 16);

        $izvor = null;
        $referer = (string) $zahtev->headers->get('referer');
        $domacin = $referer !== '' ? parse_url($referer, PHP_URL_HOST) : null;
        if ($domacin && $domacin !== $zahtev->getHost()) {
            $izvor = mb_substr(preg_replace('/^www\./', '', strtolower($domacin)), 0, 100);
        }

        $uredjaj = preg_match('/ipad|tablet/i', $agent) ? 'tablet'
            : (preg_match('/mobi|android|iphone/i', $agent) ? 'mobilni' : 'racunar');

        if ($materijalId === null && preg_match('#^materijal/(\d+)$#', $zahtev->path(), $poklapanje)) {
            $materijalId = (int) $poklapanje[1];
        }

        self::create([
            'vrsta' => $vrsta,
            'datum' => $danas,
            'vreme' => now(),
            'putanja' => mb_substr('/' . ltrim($zahtev->path(), '/'), 0, 191),
            'materijal_id' => $materijalId,
            'posetilac' => $posetilac,
            'korisnik_id' => $zahtev->user()?->korisnik_id,
            'izvor' => $izvor,
            'uredjaj' => $uredjaj,
        ]);
    }
}
