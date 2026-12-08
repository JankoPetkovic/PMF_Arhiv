<?php

namespace Tests\Feature;

use App\Models\Korisnik;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RucniResetSifreTest extends TestCase
{
    use RefreshDatabase;

    private const NOVA_SIFRA = 'NovaSifra1!';

    /** Korisnik sa zahtevom koji je admin odobrio; vraća token iz kolačića. */
    private function odobrenZahtev(Korisnik $korisnik): string
    {
        $token = $korisnik->zatraziRucniReset();
        $korisnik->forceFill(['reset_sifre_odobren' => now()])->save();

        return $token;
    }

    public function test_zahtev_postavlja_kolacic_i_ceka_admina(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();

        $this->postJson('/reset-sifre/rucno', ['email' => $korisnik->email])
            ->assertOk()
            ->assertCookie(Korisnik::KOLACIC_RESETA);

        $korisnik->refresh();
        $this->assertNotNull($korisnik->reset_sifre_zatrazen);
        $this->assertNull($korisnik->reset_sifre_odobren);
        $this->assertNotNull($korisnik->reset_sifre_token);
    }

    public function test_nepostojeci_mejl_dobija_isti_odgovor(): void
    {
        $postoji = Korisnik::factory()->gost()->create();

        $poruka = $this->postJson('/reset-sifre/rucno', ['email' => $postoji->email])->json('message');

        $this->postJson('/reset-sifre/rucno', ['email' => 'nema.ga@pmf.edu.rs'])
            ->assertOk()
            ->assertJsonPath('message', $poruka)
            ->assertCookieMissing(Korisnik::KOLACIC_RESETA);
    }

    public function test_admin_vidi_i_odobrava_zahtev(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $korisnik = Korisnik::factory()->gost()->create();
        $korisnik->zatraziRucniReset();

        $this->actingAs($admin)
            ->get('/admin/korisnici')
            ->assertInertia(fn (Assert $stranica) => $stranica
                ->component('AdminKorisnici', false)
                ->has('zahteviResetaSifre', 1)
                ->where('zahteviResetaSifre.0.korisnik_id', $korisnik->korisnik_id)
                ->where('brojZahteva', 1));

        $this->actingAs($admin)
            ->postJson("/admin/korisnici/{$korisnik->korisnik_id}/reset-sifre")
            ->assertOk();

        $this->assertNotNull($korisnik->fresh()->reset_sifre_odobren);
    }

    public function test_samo_admin_odobrava(): void
    {
        $gost = Korisnik::factory()->gost()->create();
        $korisnik = Korisnik::factory()->gost()->create();
        $korisnik->zatraziRucniReset();

        $this->actingAs($gost)
            ->postJson("/admin/korisnici/{$korisnik->korisnik_id}/reset-sifre")
            ->assertStatus(403);

        $this->assertNull($korisnik->fresh()->reset_sifre_odobren);
    }

    public function test_odobrenje_bez_zahteva_nije_moguce(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $korisnik = Korisnik::factory()->gost()->create();

        $this->actingAs($admin)
            ->postJson("/admin/korisnici/{$korisnik->korisnik_id}/reset-sifre")
            ->assertStatus(404);
    }

    public function test_admin_odbija_zahtev(): void
    {
        $admin = Korisnik::factory()->admin()->create();
        $korisnik = Korisnik::factory()->gost()->create();
        $korisnik->zatraziRucniReset();

        $this->actingAs($admin)
            ->deleteJson("/admin/korisnici/{$korisnik->korisnik_id}/reset-sifre")
            ->assertOk();

        $korisnik->refresh();
        $this->assertNull($korisnik->reset_sifre_zatrazen);
        $this->assertNull($korisnik->reset_sifre_token);
    }

    public function test_posle_odobrenja_prijava_trazi_novu_sifru(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $token = $this->odobrenZahtev($korisnik);

        $this->withCredentials()->withCookie(Korisnik::KOLACIC_RESETA, $token)
            ->postJson('/prijava', ['email' => $korisnik->email, 'sifra' => 'bilo-sta'])
            ->assertOk()
            ->assertJsonPath('potrebnaNovaSifra', true);

        $this->assertGuest();
    }

    public function test_drugi_pregledac_ne_moze_da_iskoristi_odobrenje(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $this->odobrenZahtev($korisnik);

        // Bez kolačića važi obična prijava: pogrešna šifra ne prolazi.
        $this->postJson('/prijava', ['email' => $korisnik->email, 'sifra' => 'bilo-sta'])
            ->assertStatus(401);

        $this->withCredentials()->withCookie(Korisnik::KOLACIC_RESETA, 'pogresan-token')
            ->postJson('/reset-sifre/rucno/nova', [
                'email' => $korisnik->email,
                'sifra' => self::NOVA_SIFRA,
                'sifra_potvrda' => self::NOVA_SIFRA,
            ])
            ->assertStatus(422);

        $this->assertTrue(Hash::check('lozinka123', $korisnik->fresh()->sifra));
    }

    public function test_nova_sifra_se_postavlja_i_korisnik_je_prijavljen(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $token = $this->odobrenZahtev($korisnik);

        $this->withCredentials()->withCookie(Korisnik::KOLACIC_RESETA, $token)
            ->postJson('/reset-sifre/rucno/nova', [
                'email' => $korisnik->email,
                'sifra' => self::NOVA_SIFRA,
                'sifra_potvrda' => self::NOVA_SIFRA,
            ])
            ->assertStatus(201)
            ->assertJsonMissingPath('reset_sifre_token');

        $this->assertAuthenticatedAs($korisnik);
        $korisnik->refresh();
        $this->assertTrue(Hash::check(self::NOVA_SIFRA, $korisnik->sifra));
        $this->assertNull($korisnik->reset_sifre_zatrazen);
        $this->assertNull($korisnik->reset_sifre_odobren);
        $this->assertNull($korisnik->reset_sifre_token);
    }

    public function test_nova_sifra_bez_odobrenja_ne_prolazi(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $token = $korisnik->zatraziRucniReset();

        $this->withCredentials()->withCookie(Korisnik::KOLACIC_RESETA, $token)
            ->postJson('/reset-sifre/rucno/nova', [
                'email' => $korisnik->email,
                'sifra' => self::NOVA_SIFRA,
                'sifra_potvrda' => self::NOVA_SIFRA,
            ])
            ->assertStatus(422);
    }

    public function test_isteklo_odobrenje_vraca_obicnu_prijavu(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $token = $this->odobrenZahtev($korisnik);
        $korisnik->forceFill([
            'reset_sifre_odobren' => now()->subDays(Korisnik::RESET_ODOBRENJE_VAZI_DANA + 1),
        ])->save();

        $this->withCredentials()->withCookie(Korisnik::KOLACIC_RESETA, $token)
            ->postJson('/prijava', ['email' => $korisnik->email, 'sifra' => 'bilo-sta'])
            ->assertStatus(401);
    }

    public function test_novi_zahtev_ponistava_staro_odobrenje(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $stariToken = $this->odobrenZahtev($korisnik);

        $this->postJson('/reset-sifre/rucno', ['email' => $korisnik->email])->assertOk();

        $korisnik->refresh();
        $this->assertNull($korisnik->reset_sifre_odobren);
        $this->assertFalse($korisnik->imaOdobrenReset($stariToken));
    }

    public function test_prijava_starom_sifrom_ponistava_zahtev(): void
    {
        $korisnik = Korisnik::factory()->gost()->create();
        $korisnik->zatraziRucniReset();

        $this->postJson('/prijava', ['email' => $korisnik->email, 'sifra' => 'lozinka123'])
            ->assertStatus(201);

        $this->assertNull($korisnik->fresh()->reset_sifre_zatrazen);
    }
}
