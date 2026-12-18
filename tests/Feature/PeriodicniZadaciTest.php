<?php

namespace Tests\Feature;

use App\Models\IspitniKalendar;
use App\Services\IspitniRok;
use App\Services\RasporedIspita;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Tests\TestCase;

class PeriodicniZadaciTest extends TestCase
{
    use RefreshDatabase;

    private const KLJUC = 'tajni-kljuc-za-cron-1234567890';

    /** @var list<string> adrese koje je "preuzeo" test */
    private array $preuzeto = [];

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        IspitniRok::zaboraviRokove();
        Carbon::setTestNow('2026-12-18 10:00');
        config([
            'services.cron.kljuc' => self::KLJUC,
            'ispitni_rokovi.programi' => [101 => [1, 0], 102 => [2, 0], 103 => [3, 0]],
        ]);
        RasporedIspita::$zamena = function (string $url) {
            $this->preuzeto[] = $url;
            if (str_contains($url, 'idsm=3&')) {
                throw new RuntimeException("Ne mogu da učitam $url");
            }
            return '<main><table><tr><td>1</td><td>Matematika 2</td><td>22.12.2026. u 09:00h</td><td></td><td>N. N.</td></tr></table></main>';
        };
    }

    protected function tearDown(): void
    {
        RasporedIspita::$zamena = null;
        Carbon::setTestNow();
        IspitniRok::zaboraviRokove();
        parent::tearDown();
    }

    public function test_cron_adresa_radi_samo_sa_kljucem(): void
    {
        $this->get('/cron/pogresan-kljuc-1234567890')->assertNotFound();
        config(['services.cron.kljuc' => null]);
        $this->get('/cron/' . self::KLJUC)->assertNotFound();
        $this->assertSame([], $this->preuzeto);
    }

    public function test_cron_preuzima_raspored_i_ne_ponavlja_dnevne_zadatke(): void
    {
        $prvi = $this->get('/cron/' . self::KLJUC)->assertOk()->getContent();
        $this->assertStringContainsString('Obrisane stare posete.', $prvi);
        $this->assertStringContainsString('Kalendar ne ističe uskoro.', $prvi);
        $this->assertCount(3, $this->preuzeto);

        $drugi = $this->get('/cron/' . self::KLJUC)->assertOk()->getContent();
        $this->assertSame("Ništa nije na redu.\n", $drugi);
        $this->assertCount(3, $this->preuzeto);
    }

    public function test_u_delovima_osvezava_samo_zastarele_i_neuspele(): void
    {
        $stat = IspitniRok::osvezi(null, 20);
        $this->assertSame(3, $stat['obradjeno']);
        $this->assertTrue($stat['zavrsen']);
        $this->assertSame(2, $stat['stranica']);
        $this->assertCount(1, $stat['greske']);

        // Neuspeli program ponovo posle 30 minuta, ostali tek posle 6 sati.
        Carbon::setTestNow('2026-12-18 10:31');
        $this->assertSame(1, IspitniRok::osvezi(null, 20)['obradjeno']);
        Carbon::setTestNow('2026-12-18 16:01');
        $this->assertSame(3, IspitniRok::osvezi(null, 20)['obradjeno']);
    }

    public function test_neuspela_stranica_zadrzava_ranije_ispite(): void
    {
        RasporedIspita::$zamena = fn () => '<main><table><tr><td>1</td><td>Fizika</td><td>23.12.2026. u 09:00h</td><td></td><td></td></tr></table></main>';
        IspitniRok::osvezi(null, 20);

        RasporedIspita::$zamena = fn ($url) => throw new RuntimeException("Ne mogu da učitam $url");
        Carbon::setTestNow('2026-12-18 16:01');
        $stat = IspitniRok::osvezi(null, 20);

        $this->assertCount(3, $stat['greske']);
        $this->assertSame(3, $stat['ispita']);
    }

    public function test_stari_fajl_bez_vremena_po_programu_se_osvezava_do_kraja(): void
    {
        // Fajl kakav pravi starija verzija: samo `provereno` za ceo fajl.
        Storage::disk('local')->put(config('ispitni_rokovi.fajl'), json_encode([
            'provereno' => '2026-12-18T03:00:00+01:00',
            'rasporedi' => ['2026-2' => [
                101 => ['izvor' => 'x', 'ispiti' => []],
                102 => ['izvor' => 'x', 'ispiti' => []],
                103 => ['izvor' => 'x', 'ispiti' => []],
            ]],
        ]));
        RasporedIspita::$zamena = function (string $url) {
            $this->preuzeto[] = $url;
            Carbon::setTestNow(now()->addSeconds(15)); // spora stranica: u jedan poziv staje samo deo
            return '<main><table></table></main>';
        };

        $this->assertSame(2, IspitniRok::osvezi(null, 20)['obradjeno']);
        $stat = IspitniRok::osvezi(null, 20);
        $this->assertSame(1, $stat['obradjeno']);
        $this->assertTrue($stat['zavrsen']);
    }
}
