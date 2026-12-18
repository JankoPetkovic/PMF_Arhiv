<?php

namespace Tests\Feature;

use App\Mail\KalendarIstice;
use App\Models\IspitniKalendar;
use App\Models\Korisnik;
use App\Services\IspitniRok;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class IspitniKalendarTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        IspitniRok::zaboraviRokove();
        Storage::fake('kalendari');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        IspitniRok::zaboraviRokove();
        parent::tearDown();
    }

    private function rok(string $naziv, int $idir, array $prijava, array $trajanje): array
    {
        return ['naziv' => $naziv, 'idir' => $idir, 'prijava' => $prijava, 'trajanje' => $trajanje];
    }

    public function test_kalendar_vidi_samo_admin(): void
    {
        $this->get('/admin/kalendar')->assertNotFound();
        $this->actingAs(Korisnik::factory()->gost()->create())->get('/admin/kalendar')->assertNotFound();
        $this->actingAs(Korisnik::factory()->admin()->create())->get('/admin/kalendar')
            ->assertOk()
            ->assertInertia(fn (Assert $s) => $s->component('AdminKalendar', false)->has('kalendari', 1));
    }

    public function test_admin_cuva_kalendar_sa_pdfom(): void
    {
        $rokovi = [$this->rok('Decembarski', 2, ['2027-12-16', '2027-12-19'], [
            'starije' => ['2027-12-20', '2027-12-26'],
            'prva_oas' => ['', ''], // grupa bez roka
        ])];

        $this->actingAs(Korisnik::factory()->admin()->create())->post('/admin/kalendar', [
            'skolska_godina' => 2027,
            'pdf' => UploadedFile::fake()->create('kalendar.pdf', 100, 'application/pdf'),
            'rokovi' => json_encode($rokovi),
        ])->assertRedirect('/admin/kalendar')->assertSessionHasNoErrors();

        $kalendar = IspitniKalendar::where('skolska_godina', 2027)->firstOrFail();
        $this->assertSame(['starije' => ['2027-12-20', '2027-12-26']], $kalendar->rokovi[0]['trajanje']);
        Storage::disk('kalendari')->assertExists($kalendar->pdf);
        $this->assertSame('/kalendari/akademski-kalendar-2027-2028.pdf', $kalendar->pdfAdresa());
    }

    public function test_neispravni_rokovi_se_odbijaju(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $posalji = fn (array $rokovi) => $this->actingAs($admin)->post('/admin/kalendar', [
            'skolska_godina' => 2027,
            'rokovi' => json_encode($rokovi),
        ]);

        $posalji([$this->rok('Aprilski', 5, ['2028-04-04', '2028-04-01'], ['starije' => ['2028-04-05', '2028-04-11']])])
            ->assertSessionHasErrors('rokovi');
        $posalji([$this->rok('Aprilski', 5, ['2028-04-01', '2028-04-04'], [])])
            ->assertSessionHasErrors('rokovi');
        $posalji([$this->rok('Aprilski', 5, ['2028-04-01', '2028-04-04'], ['starije' => ['2028-04-05', '']])])
            ->assertSessionHasErrors('rokovi');
        $this->assertFalse(IspitniKalendar::where('skolska_godina', 2027)->exists());
    }

    public function test_aktuelni_rok_je_isti_za_sve_godine(): void
    {
        // Pred decembarskim rokom: aktuelni je decembarski, koji ima samo starije godine.
        Carbon::setTestNow('2026-12-18');
        $this->assertSame('Decembarski', IspitniRok::aktuelni()['naziv']);
        $this->assertSame('Decembarski', IspitniRok::sledeci(IspitniRok::grupa(1, 2))['naziv']);
        $this->assertNull(IspitniRok::sledeci(IspitniRok::grupa(1, 1)));
        $this->assertSame('starije', IspitniRok::grupa(3, 2));
        $this->assertSame('Decembarski', app(IspitniRok::class)->zaPocetnu()['rok']);

        // Decembarski je u toku do 27. 12.; posle njega aktuelni je januarsko-februarski.
        Carbon::setTestNow('2026-12-27');
        $this->assertSame('Decembarski', IspitniRok::aktuelni()['naziv']);
        Carbon::setTestNow('2026-12-28');
        $prvaMaster = IspitniRok::sledeci(IspitniRok::grupa(2, 1));
        $this->assertSame('Januarsko-februarski', $prvaMaster['naziv']);
        $this->assertSame(['od' => '2027-02-01', 'do' => '2027-02-14'], $prvaMaster['trajanje']);
        $pocetna = app(IspitniRok::class)->zaPocetnu();
        $this->assertSame(['od' => '2027-01-25', 'do' => '2027-02-14'], $pocetna['trajanje']);
        $this->assertCount(2, $pocetna['trajanja']);
    }

    public function test_predmet_prve_godine_ima_termin_u_decembarskom_roku(): void
    {
        // Decembarski rok studenti 1. godine nemaju, ali stariji u njemu polažu zaostale predmete 1. godine.
        Carbon::setTestNow('2026-12-18');
        Storage::fake('local');
        $smer = \App\Models\Smer::factory()->create();
        $prva = \App\Models\Predmet::factory()->create(['smer_id' => $smer->smer_id, 'naziv' => 'Matematika 2', 'godina' => 1]);
        $treca = \App\Models\Predmet::factory()->create(['smer_id' => $smer->smer_id, 'naziv' => 'Operativni sistemi', 'godina' => 3]);
        Storage::disk('local')->put(config('ispitni_rokovi.fajl'), json_encode(['rasporedi' => ['2026-2' => [$smer->smer_id => [
            'izvor' => 'https://example.test/raspored',
            'ispiti' => [['sifra' => '', 'predmet' => 'Matematika 2', 'pismeni' => '2026-12-22T09:00', 'usmeni' => null, 'ispitivaci' => []]],
        ]]]]));

        $podaci = app(IspitniRok::class)->zaSmer($smer->fresh());

        $this->assertSame('Decembarski', $podaci['sekcije'][0]['rok']);
        $this->assertSame(['Ovaj rok nemaju studenti 1. godine.'], $podaci['sekcije'][0]['napomene']);
        $this->assertSame('2026-12-22T09:00', $podaci['predmeti'][$prva->predmet_id]['ispit']['pismeni']);
        $this->assertNull($podaci['predmeti'][$treca->predmet_id]['ispit']);
    }

    public function test_posle_poslednjeg_roka_nema_sledeceg(): void
    {
        Carbon::setTestNow('2027-10-11');
        $this->assertNull(IspitniRok::sledeci('starije'));
        $this->assertNull(app(IspitniRok::class)->zaPocetnu());
    }

    public function test_podsetnik_ide_adminima_jednom_nedeljno(): void
    {
        Mail::fake();
        $admin = Korisnik::factory()->admin()->create();
        Korisnik::factory()->gost()->create();

        Carbon::setTestNow('2027-06-01');
        $this->artisan('rokovi:podsetnik')->assertSuccessful();
        Mail::assertNothingSent();

        Carbon::setTestNow('2027-09-01'); // 39 dana do kraja oktobarskog roka
        $this->artisan('rokovi:podsetnik')->assertSuccessful();
        $this->artisan('rokovi:podsetnik')->assertSuccessful();
        Mail::assertSent(KalendarIstice::class, 1);
        Mail::assertSent(KalendarIstice::class, fn ($m) => $m->hasTo($admin->email) && $m->poslednjiDan === '2027-10-10');
    }

    public function test_neuspelo_preuzimanje_se_prijavljuje_adminima(): void
    {
        Mail::fake();
        Cache::flush();
        $admin = Korisnik::factory()->admin()->create();
        $rok = ['naziv' => 'Decembarski', 'trajanje' => ['od' => '2026-12-21', 'do' => '2026-12-27']];
        $uspeh = ['stranica' => 41, 'ispita' => 700, 'greske' => [], 'programa' => 41, 'rok' => $rok];
        $greska = ['stranica' => 40, 'ispita' => 690, 'greske' => ['Ne mogu da učitam https://example.test'], 'programa' => 41, 'rok' => $rok];

        // Jedna greška je obično trenutni zastoj sajta fakulteta: mejl tek kad se ponovi zaredom.
        $this->assertSame(0, IspitniRok::prijaviProbleme($greska, '2026-12-18'));
        $this->assertSame(0, IspitniRok::prijaviProbleme($uspeh, '2026-12-18'));
        $this->assertSame(0, IspitniRok::prijaviProbleme($greska, '2026-12-18'));
        Mail::assertNothingSent();

        $this->assertSame(1, IspitniRok::prijaviProbleme($greska, '2026-12-18'));
        $this->assertSame(0, IspitniRok::prijaviProbleme($greska, '2026-12-18')); // najviše jednom dnevno
        Mail::assertSent(\App\Mail\PreuzimanjeNijeUspelo::class, 1);
        Mail::assertSent(\App\Mail\PreuzimanjeNijeUspelo::class, fn ($m) => $m->hasTo($admin->email)
            && $m->problemi === ['Nije učitano 1 od 41 stranica rasporeda.']);
    }

    public function test_nijedan_ispit_je_problem_tek_pred_rok(): void
    {
        $rok = ['naziv' => 'Decembarski', 'trajanje' => ['od' => '2026-12-21', 'do' => '2026-12-27']];
        $prazno = ['stranica' => 41, 'ispita' => 0, 'greske' => [], 'programa' => 41, 'rok' => $rok];

        // Dve nedelje pre roka raspored obično još nije objavljen.
        $this->assertSame([], IspitniRok::problemiPreuzimanja($prazno, '2026-12-07'));
        $this->assertCount(1, IspitniRok::problemiPreuzimanja($prazno, '2026-12-18'));
        $this->assertStringContainsString('je u toku', IspitniRok::problemiPreuzimanja($prazno, '2026-12-22')[0]);
    }

    public function test_novi_kalendar_gasi_podsetnik(): void
    {
        IspitniKalendar::create(['skolska_godina' => 2027, 'rokovi' => [
            $this->rok('Oktobarski', 11, ['2028-09-23', '2028-09-24'], ['starije' => ['2028-09-25', '2028-10-08']]),
        ]]);
        $this->assertNull(IspitniRok::kalendarIstice('2027-09-01'));
    }

    public function test_naziv_predmeta_se_poredi_bez_kvacica_i_cirilice(): void
    {
        $this->assertSame(IspitniRok::kljuc('Računarska grafika 2'), IspitniRok::kljuc('Рачунарска графика 2'));
        $this->assertSame(IspitniRok::kljuc('Internet pametnih uređaja'), IspitniRok::kljuc('Internet pametnih uredjaja'));
        $this->assertSame('2. i 3. godina', IspitniRok::opisGodina([2, 3]));
        $this->assertSame(IspitniRok::kljuc('Engleski jezik II'), IspitniRok::kljuc('Engleski jezik 2'));
        $this->assertSame(IspitniRok::kljuc('Web programiranje'), IspitniRok::kljuc('Veb programiranje'));
        $this->assertSame(IspitniRok::kljuc('Teorija i praksa'), 'teorijaipraksa'); // veznik "i" nije broj
    }

    public function test_greska_u_kucanju_se_povezuje_a_drugi_broj_ne(): void
    {
        $ispit = fn ($naziv) => ['predmet' => $naziv];
        $raspored = [];
        foreach (['Dizajn i analiza algoritama', 'Regionalna geografija Srbije 2', 'Mehanika'] as $naziv) {
            $raspored[IspitniRok::kljuc($naziv)] = $ispit($naziv);
        }

        $this->assertSame('Dizajn i analiza algoritama', IspitniRok::pronadji($raspored, IspitniRok::kljuc('Dizaj i analiza algoritama'))['predmet']);
        $this->assertNull(IspitniRok::pronadji($raspored, IspitniRok::kljuc('Regionalna geografija Srbije I')));
        $this->assertNull(IspitniRok::pronadji($raspored, IspitniRok::kljuc('Mehanik'))); // kratak naziv: samo tačno
    }
}
