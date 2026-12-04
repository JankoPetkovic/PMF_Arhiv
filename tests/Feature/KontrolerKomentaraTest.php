<?php

namespace Tests\Feature;

use App\Models\Komentar;
use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\Predmet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KontrolerKomentaraTest extends TestCase
{
    use RefreshDatabase;

    private function komentar(Korisnik $autor, array $cilj): Komentar
    {
        return Komentar::create($cilj + ['korisnik_id' => $autor->korisnik_id, 'telo' => 'Tekst', 'datum' => now()]);
    }

    public function test_neprijavljen_cita_komentare_bez_mejla_autora(): void
    {
        $autor = Korisnik::factory()->gost()->create();
        $predmet = Predmet::factory()->create();
        $this->komentar($autor, ['predmet_id' => $predmet->predmet_id]);

        $this->getJson('/komentari?predmet_id=' . $predmet->predmet_id)
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.telo', 'Tekst')
            ->assertJsonPath('0.moze_obrisati', false)
            ->assertDontSee($autor->email);
    }

    public function test_neprijavljen_ne_moze_da_komentarise(): void
    {
        $predmet = Predmet::factory()->create();

        $this->postJson('/komentari', ['predmet_id' => $predmet->predmet_id, 'telo' => 'Zdravo'])
            ->assertStatus(401);
        $this->assertDatabaseCount('komentar', 0);
    }

    public function test_neverifikovan_ne_moze_da_komentarise(): void
    {
        $korisnik = Korisnik::factory()->gost()->neverifikovan()->create();
        $predmet = Predmet::factory()->create();

        $this->actingAs($korisnik)
            ->postJson('/komentari', ['predmet_id' => $predmet->predmet_id, 'telo' => 'Zdravo'])
            ->assertStatus(403);
        $this->assertDatabaseCount('komentar', 0);
    }

    public function test_verifikovan_komentarise_predmet_i_materijal(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $materijal = Materijal::factory()->create();

        $this->actingAs($korisnik)
            ->postJson('/komentari', ['predmet_id' => $materijal->predmet_id, 'telo' => 'O predmetu'])
            ->assertStatus(201);
        $this->actingAs($korisnik)
            ->postJson('/komentari', ['materijal_id' => $materijal->materijal_id, 'telo' => 'O materijalu'])
            ->assertStatus(201)
            ->assertJsonPath('moze_obrisati', true);

        // Komentari predmeta i materijala se ne mešaju.
        $this->getJson('/komentari?materijal_id=' . $materijal->materijal_id)
            ->assertJsonCount(1)
            ->assertJsonPath('0.telo', 'O materijalu');
        $this->getJson('/materijali')->assertJsonPath('data.0.broj_komentara', 1);
    }

    public function test_odbija_dva_cilja_prazan_i_predug_tekst(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $materijal = Materijal::factory()->create();
        $cilj = ['materijal_id' => $materijal->materijal_id];

        $this->actingAs($korisnik)
            ->postJson('/komentari', $cilj + ['predmet_id' => $materijal->predmet_id, 'telo' => 'x'])
            ->assertStatus(422);
        $this->actingAs($korisnik)->postJson('/komentari', $cilj + ['telo' => '   '])->assertStatus(422);
        $this->actingAs($korisnik)->postJson('/komentari', $cilj + ['telo' => str_repeat('a', 1001)])->assertStatus(422);
        $this->actingAs($korisnik)->postJson('/komentari', ['telo' => 'bez cilja'])->assertStatus(422);
        $this->assertDatabaseCount('komentar', 0);
    }

    public function test_brisu_samo_autor_i_admin(): void
    {
        $autor = Korisnik::factory()->gost()->create();
        $drugi = Korisnik::factory()->gost()->create();
        $admin = Korisnik::factory()->admin()->create();
        $predmet = Predmet::factory()->create();
        $prvi = $this->komentar($autor, ['predmet_id' => $predmet->predmet_id]);
        $drugiKomentar = $this->komentar($autor, ['predmet_id' => $predmet->predmet_id]);

        $this->actingAs($drugi)->deleteJson('/komentari/' . $prvi->komentar_id)->assertStatus(403);
        $this->actingAs($autor)->deleteJson('/komentari/' . $prvi->komentar_id)->assertNoContent();
        $this->actingAs($admin)->deleteJson('/komentari/' . $drugiKomentar->komentar_id)->assertNoContent();
        $this->assertDatabaseCount('komentar', 0);
    }

    public function test_stranica_materijala_krije_mejl_od_neprijavljenih(): void
    {
        $this->withoutVite();
        $materijal = Materijal::factory()->create();

        $this->get('/materijal/' . $materijal->materijal_id)
            ->assertOk()
            ->assertInertia(fn (Assert $strana) => $strana
                ->component('StranicaMaterijala', false) // stranice su u js/Stranice
                ->where('materijal.materijal_id', $materijal->materijal_id)
                ->where('materijal.korisnik', null));
    }

    public function test_lista_i_pocetna_kriju_mejl_autora_od_neprijavljenih(): void
    {
        $this->withoutVite();
        $materijal = Materijal::factory()->create();
        $mejl = $materijal->korisnik->email;

        $this->getJson('/materijali')
            ->assertOk()
            ->assertJsonPath('data.0.korisnik', null)
            ->assertDontSee($mejl);
        $this->get('/')->assertOk()->assertDontSee($mejl);

        // Prijavljen korisnik i dalje dobija mejl (kartica i prava ga koriste).
        $this->actingAs(Korisnik::factory()->gost()->create())
            ->getJson('/materijali')
            ->assertJsonPath('data.0.korisnik', $mejl);
    }

    public function test_obrisan_materijal_nema_stranicu_ni_komentare(): void
    {
        $materijal = Materijal::factory()->create();
        $materijal->delete();

        $this->get('/materijal/' . $materijal->materijal_id)->assertNotFound();
        $this->getJson('/komentari?materijal_id=' . $materijal->materijal_id)->assertStatus(422);
    }
}
