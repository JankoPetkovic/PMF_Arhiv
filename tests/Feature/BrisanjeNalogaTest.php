<?php

namespace Tests\Feature;

use App\Models\Komentar;
use App\Models\Korisnik;
use App\Models\Materijal;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BrisanjeNalogaTest extends TestCase
{
    use RefreshDatabase;

    public function test_gost_ne_moze_da_brise_nalog(): void
    {
        $this->deleteJson('/nalog', ['sifra' => 'lozinka123'])->assertUnauthorized();
    }

    public function test_pogresna_lozinka_ne_brise_nalog(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();

        $this->actingAs($korisnik)->deleteJson('/nalog', ['sifra' => 'pogresna'])
            ->assertStatus(422)
            ->assertJsonPath('errors.sifra.0', 'Pogrešna lozinka.');

        $this->assertNull($korisnik->fresh()->datum_brisanja_naloga);
    }

    public function test_brisanje_uklanja_licne_podatke_a_materijali_ostaju(): void
    {
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'pera@example.com', 'ime' => 'Pera']);
        $materijal = Materijal::factory()->create(['korisnik_id' => $korisnik->korisnik_id]);
        Komentar::create(['korisnik_id' => $korisnik->korisnik_id, 'materijal_id' => $materijal->materijal_id, 'telo' => 'Hvala', 'datum' => now()]);

        $this->actingAs($korisnik)->deleteJson('/nalog', ['sifra' => 'lozinka123'])->assertOk();

        $this->assertGuest();
        $obrisan = $korisnik->fresh();
        $this->assertNotNull($obrisan->datum_brisanja_naloga);
        $this->assertSame('Obrisan', $obrisan->ime);
        $this->assertNotSame('pera@example.com', $obrisan->email);
        $this->assertSame('', $obrisan->broj_indeksa);
        $this->assertSame(0, Komentar::where('korisnik_id', $korisnik->korisnik_id)->count());
        $this->assertTrue(Materijal::whereKey($materijal->materijal_id)->exists());

        // Stari mejl više ne otvara nalog, a uz materijal nema mejla autora.
        $this->postJson('/prijava', ['email' => 'pera@example.com', 'sifra' => 'lozinka123'])->assertUnauthorized();
        $this->actingAs(Korisnik::factory()->gost()->create())
            ->get('/materijal/' . $materijal->materijal_id)
            ->assertInertia(fn (Assert $strana) => $strana->where('materijal.korisnik', null));
    }

    public function test_jedini_admin_ne_moze_da_obrise_nalog(): void
    {
        $admin = Korisnik::factory()->admin()->create();

        $this->actingAs($admin)->deleteJson('/nalog', ['sifra' => 'lozinka123'])->assertStatus(422);
        $this->assertNull($admin->fresh()->datum_brisanja_naloga);

        Korisnik::factory()->admin()->create();
        $this->actingAs($admin)->deleteJson('/nalog', ['sifra' => 'lozinka123'])->assertOk();
    }

    public function test_pravila_i_podaci_o_vlasniku(): void
    {
        config(['sajt.vlasnik' => 'Janko Petković', 'sajt.kontakt' => 'janko.petkovic@pmf-arhiv.com']);

        $this->get('/pravila')->assertOk()->assertInertia(fn (Assert $strana) => $strana
            ->component('Pravila', false)
            ->where('sajt.vlasnik', 'Janko Petković')
            ->where('sajt.kontakt', 'janko.petkovic@pmf-arhiv.com'));
    }
}
