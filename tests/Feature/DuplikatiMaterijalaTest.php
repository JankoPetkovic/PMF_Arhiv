<?php

namespace Tests\Feature;

use App\Http\Controllers\KontrolerDriveImporta;
use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\PodtipMaterijala;
use App\Models\PoslatiMaterijal;
use App\Models\Predmet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DuplikatiMaterijalaTest extends TestCase
{
    use RefreshDatabase;

    private Predmet $predmet;
    private Predmet $drugi;
    private PodtipMaterijala $podtip;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Storage::fake('public');
        Mail::fake();
        $this->predmet = Predmet::factory()->create();
        $this->drugi = Predmet::factory()->create(['smer_id' => $this->predmet->smer_id]);
        $this->podtip = PodtipMaterijala::factory()->create();
    }

    private function pdf(string $naziv = 'rok.pdf', string $sadrzaj = 'A'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($naziv, "%PDF-1.4\n{$sadrzaj}\n%%EOF");
    }

    private function objavi(UploadedFile $fajl, ?Predmet $predmet = null)
    {
        $predmet ??= $this->predmet;
        $korisnik = Korisnik::factory()->gost()->create();
        $smer = $predmet->smer;

        return $this->actingAs($korisnik)->postJson('/materijali', [
            'fajl' => $fajl,
            'korisnickiMejl' => $korisnik->email,
            'departman' => json_encode(['naziv' => $smer->departman->naziv]),
            'nivoStudija' => json_encode(['nivo_studija' => $smer->nivoStudija->nivo_studija]),
            'smer' => json_encode(['naziv_smera' => $smer->naziv_smera]),
            'godina' => json_encode(['naziv' => $predmet->godina . '. Godina']),
            'predmet' => json_encode($predmet->only('predmet_id', 'naziv')),
            'tipMaterijala' => json_encode($this->podtip->tip->only('naziv')),
            'podtipMaterijala' => json_encode($this->podtip->only('podtip_materijala_id', 'naziv')),
            'akademskaGodina' => '2026-27',
        ]);
    }

    private function posalji(UploadedFile $fajl, ?Predmet $predmet = null)
    {
        $predmet ??= $this->predmet;
        return $this->postJson('/materijali/posalji', [
            'fajl' => $fajl, 'smer_id' => $predmet->smer_id, 'predmet_id' => $predmet->predmet_id,
        ]);
    }

    /** Materijal kakav je postojao pre uvođenja otiska. */
    private function stari(string $sadrzaj, ?Predmet $predmet = null): Materijal
    {
        $materijal = Materijal::factory()->create([
            'predmet_id' => ($predmet ?? $this->predmet)->predmet_id,
            'podtip_materijala_id' => $this->podtip->podtip_materijala_id,
        ]);
        Storage::disk('public')->put($materijal->vratiPutanju(), $sadrzaj);
        return $materijal;
    }

    public function test_isti_fajl_na_istom_predmetu_se_ne_objavljuje_ni_pod_drugim_imenom(): void
    {
        $this->objavi($this->pdf())->assertOk()->assertJsonPath('na_drugim_predmetima', []);
        $postojeci = Materijal::sole();

        $this->objavi($this->pdf('drugo ime.pdf'))->assertStatus(409)
            ->assertJsonPath('postojeci.materijal_id', $postojeci->materijal_id);
        $this->assertSame(1, Materijal::count());
        $this->assertCount(1, Storage::disk('public')->allFiles());

        // Drugačiji sadržaj pod istim imenom nije duplikat.
        $this->objavi($this->pdf('rok.pdf', 'B'))->assertOk();
        $this->assertSame(2, Materijal::count());
    }

    public function test_isti_fajl_na_drugom_predmetu_se_objavljuje_uz_napomenu(): void
    {
        $this->objavi($this->pdf())->assertOk();
        $this->objavi($this->pdf(), $this->drugi)->assertOk()
            ->assertJsonCount(1, 'na_drugim_predmetima')
            ->assertJsonPath('na_drugim_predmetima.0.predmet_id', $this->predmet->predmet_id);
        $this->assertSame(2, Materijal::count());
    }

    public function test_obrisan_materijal_i_red_bez_fajla_ne_sprecavaju_ponovno_dodavanje(): void
    {
        $this->objavi($this->pdf())->assertOk();
        Materijal::sole()->delete();
        $this->objavi($this->pdf())->assertOk();

        Storage::disk('public')->delete(Materijal::sole()->vratiPutanju());
        $this->objavi($this->pdf())->assertOk();
        $this->assertSame(2, Materijal::count());
    }

    public function test_slanje_na_odobrenje_odbija_objavljen_i_vec_poslat_fajl(): void
    {
        $this->posalji($this->pdf())->assertCreated();
        $this->posalji($this->pdf('kopija.pdf'))->assertStatus(409)->assertJsonPath('postojeci', null);
        $this->posalji($this->pdf(), $this->drugi)->assertCreated();
        $this->assertSame(2, PoslatiMaterijal::count());
        $this->assertCount(2, Storage::disk('local')->allFiles());

        $this->objavi($this->pdf('b.pdf', 'B'))->assertOk();
        $this->posalji($this->pdf('b.pdf', 'B'))->assertStatus(409)
            ->assertJsonPath('postojeci.materijal_id', Materijal::sole()->materijal_id);
    }

    public function test_admin_vidi_duplikat_i_ne_moze_da_ga_objavi_na_istom_predmetu(): void
    {
        $this->posalji($this->pdf())->assertCreated();
        $poslati = PoslatiMaterijal::sole();
        $this->objavi($this->pdf('ranije.pdf'))->assertOk();

        $this->actingAs(Korisnik::factory()->admin()->create());
        $this->get('/admin/materijali')->assertInertia(fn (Assert $s) => $s
            ->has('poslati.0.vec_objavljen', 1)
            ->where('poslati.0.vec_objavljen.0.naziv', 'ranije.pdf'));

        $odobri = fn (Predmet $predmet) => $this->postJson("/admin/materijali/{$poslati->poslati_materijal_id}/objavi", [
            'naziv' => 'rok.pdf', 'predmet_id' => $predmet->predmet_id,
            'podtip_materijala_id' => $this->podtip->podtip_materijala_id, 'skolska_godina' => '2026-27',
        ]);
        $odobri($this->predmet)->assertStatus(409);
        Storage::disk('local')->assertExists($poslati->putanja);
        $odobri($this->drugi)->assertOk();
        $this->assertSame(2, Materijal::count());
    }

    private function obrisi(Materijal ...$materijali)
    {
        return $this->postJson('/admin/duplikati/obrisi', ['materijali' => array_map(fn ($m) => $m->materijal_id, $materijali)]);
    }

    public function test_stranicu_duplikata_vidi_samo_admin(): void
    {
        $materijal = $this->stari('x');
        foreach ([null, Korisnik::factory()->gost()->create()] as $korisnik) {
            if ($korisnik) {
                $this->actingAs($korisnik);
            }
            $this->get('/admin/duplikati')->assertNotFound();
            $this->obrisi($materijal)->assertNotFound();
        }
        $this->assertSame(1, Materijal::count());
    }

    public function test_grupe_duplikata_i_predlog_sta_je_visak(): void
    {
        $deljen = [$this->stari('deljeno'), $this->stari('deljeno', $this->drugi)];
        $isti = [$this->stari('isto'), $this->stari('isto'), $this->stari('isto', $this->drugi)];
        $this->stari('jedinstveno');
        Materijal::factory()->create(); // bez fajla
        Artisan::call('materijali:otisci');
        \App\Models\Komentar::create([
            'materijal_id' => $isti[1]->materijal_id, 'korisnik_id' => $isti[1]->korisnik_id, 'telo' => 'Hvala', 'datum' => now(),
        ]);

        $this->actingAs(Korisnik::factory()->admin()->create())->get('/admin/duplikati')
            ->assertInertia(fn (Assert $s) => $s
                ->component('AdminDuplikati', false)
                ->has('grupe', 2)
                ->where('neuporedjenih', 1)
                ->where('grupe.0.isti_predmet', true)
                ->has('grupe.0.materijali', 3)
                // Ostaje kopija sa komentarom, iako je novija; kopija na drugom predmetu nije višak.
                ->where('grupe.0.materijali.0.visak', true)
                ->where('grupe.0.materijali.1.visak', false)
                ->where('grupe.0.materijali.1.komentara', 1)
                ->where('grupe.0.materijali.2.visak', false)
                ->where('grupe.1.isti_predmet', false)
                ->where('grupe.1.materijali.0.materijal_id', $deljen[0]->materijal_id)
                ->where('grupe.1.materijali.0.visak', false)
                ->where('grupe.1.materijali.1.visak', false));
    }

    public function test_brisu_se_samo_izabrane_kopije_i_bar_jedna_ostaje(): void
    {
        [$a, $b, $c] = [$this->stari('isto'), $this->stari('isto'), $this->stari('isto')];
        [$d, $e] = [$this->stari('drugo'), $this->stari('drugo')];
        Artisan::call('materijali:otisci');
        $this->actingAs(Korisnik::factory()->admin()->create());

        // Jedna grupa bi ostala prazna, pa se ne briše ništa ni iz druge.
        $this->obrisi($a, $d, $e)->assertStatus(422);
        $this->assertSame(5, Materijal::count());

        $this->obrisi($a, $c, $d)->assertOk()->assertJsonCount(3, 'obrisani');
        $this->assertEqualsCanonicalizing([$b->materijal_id, $e->materijal_id], Materijal::pluck('materijal_id')->all());
        $this->obrisi($b)->assertStatus(422);

        // Kopija čiji fajl ne postoji ne računa se kao ona koja ostaje.
        $f = $this->stari('drugo');
        Artisan::call('materijali:otisci');
        Storage::disk('public')->delete($f->vratiPutanju());
        $this->obrisi($e)->assertStatus(422);
        $this->assertSame(3, Materijal::count());
    }

    public function test_materijal_bez_otiska_se_ne_brise_kao_duplikat(): void
    {
        $materijal = $this->stari('x');
        $this->actingAs(Korisnik::factory()->admin()->create());
        $this->obrisi($materijal)->assertStatus(422);
        $this->assertSame(1, Materijal::count());
    }

    /** Uvoz bez pravog Google Drive-a: spisak fajlova i sadržaj zadaje test. */
    private function veziDrive(array $fajlovi, string $sadrzaj = ''): void
    {
        $this->app->bind(KontrolerDriveImporta::class, fn () => new class($fajlovi, $sadrzaj) extends KontrolerDriveImporta {
            public function __construct(private array $lista, private string $sadrzaj) {}

            protected function napraviDriveKlijent(): \Google\Service\Drive
            {
                $drive = (new \ReflectionClass(\Google\Service\Drive::class))->newInstanceWithoutConstructor();
                $drive->files = new class($this->sadrzaj) {
                    public function __construct(private string $sadrzaj) {}

                    public function get(string $id, array $opcije): \GuzzleHttp\Psr7\Response
                    {
                        return new \GuzzleHttp\Psr7\Response(200, [], $this->sadrzaj);
                    }
                };
                return $drive;
            }

            protected function listaFajlova(\Google\Service\Drive $drive, string $folderId, string $putanja = ''): array
            {
                return $this->lista;
            }
        });
    }

    public function test_drive_spisak_prepoznaje_isti_sadrzaj_pod_drugim_imenom(): void
    {
        $this->predmet->update(['naziv' => 'Analiza', 'godina' => 1]);
        $this->drugi->update(['naziv' => 'Algebra', 'godina' => 1]);
        $this->objavi($this->pdf(), $this->predmet->fresh())->assertOk();
        $otisak = Materijal::sole()->otisak;

        $fajl = fn (string $id, string $putanja, ?string $otisak) => [
            'id' => $id, 'naziv' => "{$id}.pdf", 'velicina' => 1, 'putanja' => $putanja, 'otisak' => $otisak,
        ];
        $this->veziDrive([
            $fajl('isti', '1. godina/Analiza', $otisak),
            $fajl('drugi', '1. godina/Algebra', $otisak),
            $fajl('nov', '1. godina/Analiza', str_repeat('0', 64)),
            $fajl('bez', '1. godina/Analiza', null),
        ]);
        $fajlovi = collect($this->actingAs(Korisnik::factory()->admin()->create())
            ->getJson("/admin/drive/fajlovi?folder_id=x&smer_id={$this->predmet->smer_id}")->assertOk()->json('fajlovi'))->keyBy('drive_id');

        $this->assertSame(
            ['isti' => true, 'drugi' => false, 'nov' => false, 'bez' => false],
            $fajlovi->map(fn ($f) => $f['vec_postoji'])->all()
        );
        $this->assertCount(1, $fajlovi['drugi']['vec_objavljen']);
        $this->assertSame([], $fajlovi['nov']['vec_objavljen']);
    }

    public function test_drive_uvoz_preskace_isti_fajl_u_istom_folderu(): void
    {
        $this->veziDrive([], "%PDF-1.4\nX\n%%EOF");
        $stavka = fn (string $id) => [
            'drive_id' => $id, 'naziv' => 'skripta.pdf', 'predmet_id' => $this->predmet->predmet_id,
            'podtip_materijala_id' => $this->podtip->podtip_materijala_id, 'skolska_godina' => '2026-27',
        ];
        $this->actingAs(Korisnik::factory()->admin()->create())
            ->postJson('/admin/drive/uvezi', ['stavke' => [$stavka('a'), $stavka('b')]])->assertOk()
            ->assertJsonPath('uspesnih', 1)
            ->assertJsonCount(1, 'gresaka')
            ->assertJsonPath('gresaka.0.drive_id', 'b')
            ->assertJsonPath('gresaka.0.vec_postoji', true);
        $this->assertSame(1, Materijal::count());
    }

    public function test_komanda_racuna_otiske_i_ispisuje_duplikate(): void
    {
        $a = $this->stari('isto');
        $b = $this->stari('isto');
        $c = $this->stari('deljeno');
        $d = $this->stari('deljeno', $this->drugi);
        $sam = $this->stari('jedinstveno');
        $bez = Materijal::factory()->create();

        $this->assertSame(0, Artisan::call('materijali:otisci'));
        $ispis = Artisan::output();

        $this->assertStringContainsString('Izračunato otisaka: 5.', $ispis);
        $this->assertStringContainsString("materijal {$bez->materijal_id}: {$bez->naziv}", $ispis);
        [$isti, $razni] = explode('Isti fajl samo na različitim predmetima', $ispis);
        foreach ([[$isti, [$a, $b]], [$razni, [$c, $d]]] as [$deo, $materijali]) {
            foreach ($materijali as $m) {
                $this->assertMatchesRegularExpression("#/materijal/{$m->materijal_id}\\s#", $deo);
            }
        }
        $this->assertDoesNotMatchRegularExpression("#/materijal/{$sam->materijal_id}\\s#", $ispis);
        $this->assertSame(6, Materijal::count());

        // Od sada se i stari fajlovi prepoznaju pri slanju.
        Artisan::call('materijali:otisci');
        $this->assertStringContainsString('Izračunato otisaka: 0.', Artisan::output());
    }
}
