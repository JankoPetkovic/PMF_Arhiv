<?php

namespace Tests\Feature;

use App\Mail\MaterijalObjavljen;
use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\PodtipMaterijala;
use App\Models\PoslatiMaterijal;
use App\Models\Predmet;
use App\Models\Smer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PoslatiMaterijaliTest extends TestCase
{
    use RefreshDatabase;

    private Predmet $predmet;
    private PodtipMaterijala $podtip;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Storage::fake('public');
        Mail::fake();
        $this->predmet = Predmet::factory()->create();
        $this->podtip = PodtipMaterijala::factory()->create();
    }

    private function pdf(string $naziv = 'rok.pdf'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($naziv, "%PDF-1.4\n%%EOF");
    }

    private function podaci(array $izmene = []): array
    {
        return $izmene + [
            'fajl' => $this->pdf(),
            'smer_id' => $this->predmet->smer_id,
            'predmet_id' => $this->predmet->predmet_id,
        ];
    }

    private function odobrenje(array $izmene = []): array
    {
        return $izmene + [
            'naziv' => 'rok.pdf',
            'predmet_id' => $this->predmet->predmet_id,
            'podtip_materijala_id' => $this->podtip->podtip_materijala_id,
            'skolska_godina' => '2026-27',
        ];
    }

    private function posalji(array $izmene = [])
    {
        return $this->postJson('/materijali/posalji', $this->podaci($izmene));
    }

    public function test_gost_salje_fajl_koji_nije_javan(): void
    {
        $this->posalji()->assertCreated();

        $poslati = PoslatiMaterijal::sole();
        $this->assertNull($poslati->korisnik_id);
        $this->assertSame('rok.pdf', $poslati->naziv);
        Storage::disk('local')->assertExists($poslati->putanja);
        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame(0, Materijal::count());
    }

    public function test_neverifikovan_korisnik_salje_pod_svojim_imenom(): void
    {
        $korisnik = Korisnik::factory()->gost()->neverifikovan()->create();
        $this->actingAs($korisnik)->posalji()->assertCreated();
        $this->assertSame($korisnik->korisnik_id, PoslatiMaterijal::sole()->korisnik_id);
    }

    public function test_drive_link_moze_bez_predmeta(): void
    {
        $this->postJson('/materijali/posalji', [
            'veza' => 'https://drive.google.com/drive/folders/abc', 'smer_id' => $this->predmet->smer_id,
        ])->assertCreated();
        $this->assertNull(PoslatiMaterijal::sole()->putanja);
    }

    #[DataProvider('neispravneVeze')]
    public function test_druge_veze_se_odbijaju(string $veza): void
    {
        $this->postJson('/materijali/posalji', ['veza' => $veza, 'smer_id' => $this->predmet->smer_id])
            ->assertJsonValidationErrors('veza');
    }

    public static function neispravneVeze(): array
    {
        return [['javascript:alert(1)'], ['https://drive.google.com.zlo.example/x'], ['http://drive.google.com/x'], ['tekst']];
    }

    public function test_fajl_trazi_predmet_sa_istog_smera(): void
    {
        $this->posalji(['predmet_id' => null])->assertJsonValidationErrors('predmet_id');
        $this->posalji(['smer_id' => Smer::factory()->create()->smer_id])->assertJsonValidationErrors('predmet_id');
        $this->postJson('/materijali/posalji', ['smer_id' => $this->predmet->smer_id])->assertJsonValidationErrors('fajl');
    }

    #[DataProvider('opasniNazivi')]
    public function test_opasan_naziv_se_odbija(string $naziv): void
    {
        $this->posalji(['fajl' => $this->pdf($naziv)])->assertJsonValidationErrors('fajl');
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public static function opasniNazivi(): array
    {
        return [['rok.php'], ['rok.php.pdf'], ['rok.phtml'], ['rok.html'], ['rok.svg'], ['rok']];
    }

    public function test_verifikovan_korisnik_objavljuje_odmah_i_nove_formate(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $smer = $this->predmet->smer;
        $podaci = fn (UploadedFile $fajl) => [
            'fajl' => $fajl,
            'korisnickiMejl' => $korisnik->email,
            'departman' => json_encode(['naziv' => $smer->departman->naziv]),
            'nivoStudija' => json_encode(['nivo_studija' => $smer->nivoStudija->nivo_studija]),
            'smer' => json_encode(['naziv_smera' => $smer->naziv_smera]),
            'godina' => json_encode(['naziv' => $this->predmet->godina . '. Godina']),
            'predmet' => json_encode($this->predmet->only('predmet_id', 'naziv')),
            'tipMaterijala' => json_encode($this->podtip->tip->only('naziv')),
            'podtipMaterijala' => json_encode($this->podtip->only('podtip_materijala_id', 'naziv')),
            'akademskaGodina' => '2026-27',
        ];
        $heic = "\x00\x00\x00\x18ftypheic\x00\x00\x00\x00mif1heic" . str_repeat("\x00", 64);
        $webp = "RIFF\x24\x00\x00\x00WEBPVP8 " . str_repeat("\x00", 64);
        $rar = "Rar!\x1a\x07\x01\x00" . str_repeat("\x00", 64);

        $this->actingAs($korisnik);
        foreach (['a.heic' => $heic, 'b.webp' => $webp, 'c.rar' => $rar] as $naziv => $sadrzaj) {
            $this->postJson('/materijali', $podaci(UploadedFile::fake()->createWithContent($naziv, $sadrzaj)))->assertOk();
        }
        $this->assertSame(3, Materijal::count());
        $this->assertSame(0, PoslatiMaterijal::count());

        $this->postJson('/materijali', $podaci($this->pdf('x.php')))->assertStatus(422);
        $this->assertSame(3, Materijal::count());
    }

    public function test_izmena_ne_moze_da_preimenuje_fajl_u_skriptu(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $materijal = Materijal::factory()->create(['korisnik_id' => $korisnik->korisnik_id]);

        $this->actingAs($korisnik)->putJson("/materijali/{$materijal->materijal_id}", [
            'naziv' => 'x.php',
            'predmet_id' => $materijal->predmet_id,
            'podtipMaterijala' => ['podtip_materijala_id' => $materijal->podtip_materijala_id],
            'skolskaGodina' => '2026-27',
        ])->assertJsonValidationErrors('naziv');
    }

    public function test_samo_admin_vidi_i_odobrava(): void
    {
        $this->posalji()->assertCreated();
        $id = PoslatiMaterijal::sole()->poslati_materijal_id;

        foreach ([null, Korisnik::factory()->gost()->create()] as $korisnik) {
            if ($korisnik) {
                $this->actingAs($korisnik);
            }
            $this->get('/admin/materijali')->assertNotFound();
            $this->get("/admin/materijali/{$id}/fajl")->assertNotFound();
            $this->postJson("/admin/materijali/{$id}/objavi", $this->odobrenje())->assertNotFound();
            $this->deleteJson("/admin/materijali/{$id}")->assertNotFound();
        }
        $this->assertSame(1, PoslatiMaterijal::count());
        $this->get('/pravila')->assertInertia(fn (Assert $s) => $s->where('brojPoslatihMaterijala', null));
    }

    public function test_admin_pregleda_i_odobrava(): void
    {
        $korisnik = Korisnik::factory()->gost()->neverifikovan()->create();
        $this->actingAs($korisnik)->posalji()->assertCreated();
        $poslati = PoslatiMaterijal::sole();

        $this->actingAs(Korisnik::factory()->admin()->create());
        $this->get('/admin/materijali')->assertInertia(fn (Assert $s) => $s
            ->component('AdminMaterijali', false)
            ->has('poslati', 1)
            ->where('poslati.0.predmet_id', $this->predmet->predmet_id)
            ->where('brojPoslatihMaterijala', 1));
        $this->get("/admin/materijali/{$poslati->poslati_materijal_id}/fajl")->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')->assertHeader('X-Content-Type-Options', 'nosniff');

        $adresa = "/admin/materijali/{$poslati->poslati_materijal_id}/objavi";
        $this->postJson($adresa, $this->odobrenje(['naziv' => 'rok.php']))->assertJsonValidationErrors('naziv');
        $this->postJson($adresa, $this->odobrenje(['naziv' => 'Decembarski rok.pdf']))->assertOk();
        $this->postJson($adresa, $this->odobrenje())->assertNotFound();

        $materijal = Materijal::sole();
        $this->assertSame($korisnik->korisnik_id, $materijal->korisnik_id);
        Storage::disk('public')->assertExists($materijal->vratiPutanju());
        Storage::disk('local')->assertMissing($poslati->putanja);
        $this->assertSame(0, PoslatiMaterijal::count());
        Mail::assertSent(MaterijalObjavljen::class, fn ($mejl) => $mejl->hasTo($korisnik->email)
            && str_contains($mejl->render(), "/smerovi/{$this->predmet->smer_id}?predmet={$this->predmet->predmet_id}"));
    }

    public function test_materijal_gosta_se_vodi_na_adminu_bez_mejla(): void
    {
        $this->posalji()->assertCreated();
        $admin = Korisnik::factory()->admin()->create();
        $this->actingAs($admin)
            ->postJson('/admin/materijali/' . PoslatiMaterijal::sole()->poslati_materijal_id . '/objavi', $this->odobrenje())->assertOk();
        $this->assertSame($admin->korisnik_id, Materijal::sole()->korisnik_id);
        Mail::assertNothingSent();
    }

    public function test_odbijanje_brise_fajl(): void
    {
        $this->posalji()->assertCreated();
        $poslati = PoslatiMaterijal::sole();
        $this->actingAs(Korisnik::factory()->admin()->create())
            ->deleteJson("/admin/materijali/{$poslati->poslati_materijal_id}")->assertOk();
        Storage::disk('local')->assertMissing($poslati->putanja);
        $this->assertSame(0, PoslatiMaterijal::count() + Materijal::count());
    }

    public function test_poslato_pre_registracije_prelazi_na_novi_nalog(): void
    {
        $this->posalji()->assertCreated();
        $tudji = PoslatiMaterijal::create(['smer_id' => $this->predmet->smer_id, 'veza' => 'https://drive.google.com/x']);
        Korisnik::factory()->gost()->make(); // uloga "Gost" mora da postoji

        $this->postJson('/korisnik', [
            'ime' => 'Ana', 'prezime' => 'Test', 'email' => 'ana.test@example.com',
            'sifra' => 'Lozinka1!', 'sifra_potvrda' => 'Lozinka1!', 'smerovi' => [$this->predmet->smer_id],
        ])->assertCreated();

        $nalog = Korisnik::where('email', 'ana.test@example.com')->sole();
        $this->assertSame($nalog->korisnik_id, PoslatiMaterijal::whereNotNull('putanja')->sole()->korisnik_id);
        $this->assertNull($tudji->fresh()->korisnik_id);
    }

    public function test_potvrda_naloga_vazi_sest_meseci(): void
    {
        config(['auth.verifikacija_meseci' => 6]);
        $korisnik = Korisnik::factory()->gost()->create();
        $korisnik->forceFill(['datum_verifikacije' => now()->subMonths(5)])->save();
        $this->assertTrue($korisnik->fresh()->statusVerifikacije()['verifikovan']);
        $korisnik->forceFill(['datum_verifikacije' => now()->subMonths(6)->subDays(2)])->save();
        $this->assertFalse($korisnik->fresh()->statusVerifikacije()['verifikovan']);
    }
}
