<?php

namespace Tests\Feature;

use App\Mail\ResetSifre;
use App\Mail\Verifikacija;
use App\Models\Korisnik;
use App\Support\KodZaPotvrdu;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OgranicenjeSlanjaTest extends TestCase
{
    use RefreshDatabase;

    private const MEJL = 'student@pmf.edu.rs';

    protected function setUp(): void
    {
        parent::setUp();
        Korisnik::factory()->gost()->neverifikovan()->create(['email' => self::MEJL]);
    }

    public function test_reset_kod_se_salje_najvise_jednom_u_minutu(): void
    {
        Mail::fake();
        $this->freezeTime();

        for ($i = 0; $i < 7; $i++) {
            $this->postJson('/zatrazi-reset-sifre', ['email' => self::MEJL])->assertStatus(200);
        }

        Mail::assertSent(ResetSifre::class, 1);

        $this->travel(KodZaPotvrdu::PAUZA_SEKUNDI + 1)->seconds();
        $this->postJson('/zatrazi-reset-sifre', ['email' => self::MEJL])->assertStatus(200);

        Mail::assertSent(ResetSifre::class, 2);
    }

    public function test_neuspelo_slanje_reset_koda_ne_blokira_sledeci_zahtev(): void
    {
        Mail::shouldReceive('to')->once()->andThrow(new \Exception('SMTP nije dostupan'));
        $this->postJson('/zatrazi-reset-sifre', ['email' => self::MEJL])->assertStatus(500);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => self::MEJL]);

        Mail::fake();
        $this->postJson('/zatrazi-reset-sifre', ['email' => self::MEJL])->assertStatus(200);

        Mail::assertSent(ResetSifre::class, 1);
    }

    public function test_satno_ogranicenje_vazi_i_sa_druge_ip_adrese(): void
    {
        Mail::fake();

        foreach (['/posalji-verifikaciju' => 'mejl', '/zatrazi-reset-sifre' => 'email'] as $ruta => $polje) {
            for ($i = 1; $i <= 5; $i++) {
                $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.$i"])
                    ->postJson($ruta, [$polje => self::MEJL])->assertStatus(200);
                $this->travel(KodZaPotvrdu::PAUZA_SEKUNDI + 1)->seconds();
            }

            $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.99'])
                ->postJson($ruta, [$polje => self::MEJL])->assertStatus(429);
        }

        Mail::assertSent(Verifikacija::class, 5);
        Mail::assertSent(ResetSifre::class, 5);
    }
}
