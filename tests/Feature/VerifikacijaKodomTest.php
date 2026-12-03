<?php

namespace Tests\Feature;

use App\Mail\Verifikacija;
use App\Models\Korisnik;
use App\Support\KodZaPotvrdu;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class VerifikacijaKodomTest extends TestCase
{
    use RefreshDatabase;

    private function kodIzBaze(string $email): string
    {
        $zapis = DB::table('verifikacioni_kodovi')->where('email', $email)->first();

        for ($i = 0; $i <= 999999; $i++) {
            $kandidat = str_pad((string) $i, 6, '0', STR_PAD_LEFT);
            if (KodZaPotvrdu::odgovara($zapis->kod, $kandidat)) {
                return $kandidat;
            }
        }

        $this->fail('Kod nije pronadjen.');
    }

    public function test_kod_verifikuje_korisnika(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'student@pmf.edu.rs',
            'datum_verifikacije' => null,
        ]);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email])
            ->assertStatus(200);

        Mail::assertSent(Verifikacija::class);

        $kod = $this->kodIzBaze($korisnik->email);

        $this->postJson('/potvrdi-verifikaciju', [
            'mejl' => $korisnik->email,
            'kod' => $kod,
        ])->assertStatus(200)->assertJson(['verifikovan' => true]);

        $this->assertNotNull($korisnik->fresh()->datum_verifikacije);
        $this->assertDatabaseMissing('verifikacioni_kodovi', ['email' => $korisnik->email]);
    }

    public function test_kod_sa_razmacima_i_dalje_prolazi(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'student@pmf.edu.rs',
            'datum_verifikacije' => null,
        ]);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);
        $kod = $this->kodIzBaze($korisnik->email);
        $saRazmacima = substr($kod, 0, 3) . ' ' . substr($kod, 3);

        $this->postJson('/potvrdi-verifikaciju', [
            'mejl' => $korisnik->email,
            'kod' => $saRazmacima,
        ])->assertStatus(200);
    }

    public function test_pogresan_kod_pet_puta_ponistava_zapis(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'student@pmf.edu.rs',
            'datum_verifikacije' => null,
        ]);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);
        $tacan = $this->kodIzBaze($korisnik->email);
        $pogresan = $tacan === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/potvrdi-verifikaciju', [
                'mejl' => $korisnik->email,
                'kod' => $pogresan,
            ])->assertStatus(422);
        }

        $this->assertDatabaseMissing('verifikacioni_kodovi', ['email' => $korisnik->email]);
        $this->assertNull($korisnik->fresh()->datum_verifikacije);
    }

    public function test_istekao_kod_ne_verifikuje(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'student@pmf.edu.rs',
            'datum_verifikacije' => null,
        ]);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);
        $kod = $this->kodIzBaze($korisnik->email);

        DB::table('verifikacioni_kodovi')
            ->where('email', $korisnik->email)
            ->update(['created_at' => Carbon::now()->subMinutes(KodZaPotvrdu::TRAJANJE_MINUTA + 1)]);

        $this->postJson('/potvrdi-verifikaciju', [
            'mejl' => $korisnik->email,
            'kod' => $kod,
        ])->assertStatus(422);

        $this->assertNull($korisnik->fresh()->datum_verifikacije);
    }

    public function test_novi_kod_ponistava_prethodni(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'student@pmf.edu.rs',
            'datum_verifikacije' => null,
        ]);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);
        $stariKod = $this->kodIzBaze($korisnik->email);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);
        $noviKod = $this->kodIzBaze($korisnik->email);

        $this->assertNotSame($stariKod, $noviKod, 'Novi zahtev mora dati novi kod.');

        $this->postJson('/potvrdi-verifikaciju', [
            'mejl' => $korisnik->email,
            'kod' => $stariKod,
        ])->assertStatus(422);
    }

    public function test_verifikacioni_mejl_nema_link(): void
    {
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'student@pmf.edu.rs']);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);

        $poruka = app('mailer')->getSymfonyTransport()->messages()[0]->getOriginalMessage();

        $this->assertNotEmpty($poruka->getTextBody());
        $this->assertStringNotContainsStringIgnoringCase('<a href', $poruka->getHtmlBody());
        $this->assertMatchesRegularExpression('/\b\d{6}\b/', $poruka->getTextBody());
        $this->assertMatchesRegularExpression('/\p{Cyrillic}/u', $poruka->getTextBody());
    }

    public function test_subject_pocinje_kodom(): void
    {
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'student@pmf.edu.rs']);

        $this->postJson('/posalji-verifikaciju', ['mejl' => $korisnik->email]);

        $kod = $this->kodIzBaze($korisnik->email);
        $subject = app('mailer')->getSymfonyTransport()->messages()[0]
            ->getOriginalMessage()->getSubject();

        $this->assertStringStartsWith($kod, $subject);
        $this->assertStringContainsString('ПМФ Архив', $subject);
    }
}
