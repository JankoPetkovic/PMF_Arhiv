<?php

namespace Tests\Feature;

use App\Models\Korisnik;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RucnaVerifikacijaTest extends TestCase
{
    use RefreshDatabase;

    public function test_zahtev_trazi_prijavu(): void
    {
        $this->postJson('/verifikacija/rucno')->assertStatus(401);
    }

    public function test_korisnik_salje_zahtev(): void
    {
        $korisnik = Korisnik::factory()->gost()->neverifikovan()->create();

        $this->actingAs($korisnik)
            ->postJson('/verifikacija/rucno')
            ->assertOk()
            ->assertJsonStructure(['message', 'rucna_verifikacija_zatrazena']);

        $this->assertNotNull($korisnik->fresh()->rucna_verifikacija_zatrazena);
    }

    public function test_ponovljen_zahtev_cuva_prvi_datum(): void
    {
        $prvi = Carbon::parse('2026-12-01 10:00:00');
        $korisnik = Korisnik::factory()->gost()->neverifikovan()->create();
        $korisnik->forceFill(['rucna_verifikacija_zatrazena' => $prvi])->save();

        $this->actingAs($korisnik)->postJson('/verifikacija/rucno')->assertOk();

        $this->assertTrue($korisnik->fresh()->rucna_verifikacija_zatrazena->eq($prvi));
    }

    public function test_admin_vidi_zahteve(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $trazi = Korisnik::factory()->gost()->neverifikovan()->create();
        $trazi->forceFill(['rucna_verifikacija_zatrazena' => now()])->save();
        Korisnik::factory()->gost()->neverifikovan()->create();

        $this->actingAs($admin)
            ->get('/admin/korisnici')
            ->assertInertia(fn (Assert $stranica) => $stranica
                ->component('AdminKorisnici', false)
                ->has('zahteviVerifikacije', 1)
                ->where('zahteviVerifikacije.0.korisnik_id', $trazi->korisnik_id)
                ->where('brojZahteva', 1));
    }

    public function test_admin_odobrava_zahtev(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $trazi = Korisnik::factory()->gost()->neverifikovan()->create();
        $trazi->forceFill(['rucna_verifikacija_zatrazena' => now()])->save();

        $this->actingAs($admin)
            ->postJson("/admin/korisnici/{$trazi->korisnik_id}/verifikacija")
            ->assertOk()
            ->assertJsonPath('status_verifikacije.verifikovan', true);

        $trazi->refresh();
        $this->assertNotNull($trazi->datum_verifikacije);
        $this->assertNull($trazi->rucna_verifikacija_zatrazena);
        $this->assertTrue($trazi->statusVerifikacije()['verifikovan']);
    }

    public function test_admin_odbija_zahtev(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $trazi = Korisnik::factory()->gost()->neverifikovan()->create();
        $trazi->forceFill(['rucna_verifikacija_zatrazena' => now()])->save();

        $this->actingAs($admin)
            ->deleteJson("/admin/korisnici/{$trazi->korisnik_id}/verifikacija")
            ->assertOk();

        $trazi->refresh();
        $this->assertNull($trazi->rucna_verifikacija_zatrazena);
        $this->assertNull($trazi->datum_verifikacije);
    }

    public function test_samo_admin_odobrava(): void
    {
        $gost = Korisnik::factory()->gost()->create();
        $trazi = Korisnik::factory()->gost()->neverifikovan()->create();
        $trazi->forceFill(['rucna_verifikacija_zatrazena' => now()])->save();

        $this->actingAs($gost)
            ->postJson("/admin/korisnici/{$trazi->korisnik_id}/verifikacija")
            ->assertStatus(403);

        $this->actingAs($gost)
            ->deleteJson("/admin/korisnici/{$trazi->korisnik_id}/verifikacija")
            ->assertStatus(403);

        $this->assertNull($trazi->fresh()->datum_verifikacije);
        $this->assertNotNull($trazi->fresh()->rucna_verifikacija_zatrazena);
    }

    public function test_obrisan_nalog_nema_zahtev(): void
    {
        $korisnik = Korisnik::factory()->gost()->neverifikovan()->create();
        $korisnik->forceFill(['rucna_verifikacija_zatrazena' => now()])->save();

        $korisnik->obrisiNalog();

        $this->assertNull($korisnik->fresh()->rucna_verifikacija_zatrazena);
    }
}
