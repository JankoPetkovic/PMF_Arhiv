<?php

namespace Tests\Feature;

use App\Models\Korisnik;
use App\Models\Smer;
use Database\Seeders\TipUlogeKorisnikaSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistracijaTest extends TestCase
{
    use RefreshDatabase;

    private array $podaci = [
        'ime' => 'Petar',
        'prezime' => 'Petrovic',
        'email' => 'student@pmf.edu.rs',
        'sifra' => 'lozinka123',
        'sifra_potvrda' => 'lozinka123',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(TipUlogeKorisnikaSeeder::class);
    }

    public function test_registracija_bez_broja_indeksa_cuva_smer(): void
    {
        $smer = Smer::factory()->create();

        $this->postJson('/korisnik', $this->podaci + ['smerovi' => [$smer->smer_id]])
            ->assertStatus(201);

        $korisnik = Korisnik::where('email', $this->podaci['email'])->firstOrFail();
        $this->assertSame([$smer->smer_id], $korisnik->smerovi->pluck('smer_id')->all());
    }

    public function test_bez_smera_nema_registracije(): void
    {
        foreach ([[], ['smerovi' => []], ['smerovi' => [999]]] as $smerovi) {
            $this->postJson('/korisnik', $this->podaci + $smerovi)->assertStatus(422);
        }

        $this->assertDatabaseMissing('korisnik', ['email' => $this->podaci['email']]);
    }

    public function test_gost_vidi_listu_smerova(): void
    {
        $smer = Smer::factory()->create();

        $this->getJson('/smerovi')->assertOk()->assertJsonFragment(['smer_id' => $smer->smer_id]);
    }
}
