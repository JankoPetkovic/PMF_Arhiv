<?php

namespace Tests\Feature;

use App\Mail\ResetSifre;
use App\Models\Korisnik;
use App\Support\KodZaPotvrdu;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class ResetSifreKodomTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('reset-kod:korisnik@pmf.edu.rs|127.0.0.1');
    }

    /** Hvata kod iz poslate poruke tako sto proba sve sacuvane hesove. */
    private function kodIzPoslatogMejla(string $email): string
    {
        $zapis = DB::table('password_reset_tokens')->where('email', $email)->first();

        for ($i = 0; $i <= 999999; $i++) {
            $kandidat = str_pad((string) $i, 6, '0', STR_PAD_LEFT);
            if (KodZaPotvrdu::odgovara($zapis->token, $kandidat)) {
                return $kandidat;
            }
        }

        $this->fail('Kod nije pronadjen.');
    }

    public function test_ceo_tok_od_zahteva_do_nove_sifre(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'korisnik@pmf.edu.rs',
            'sifra' => Hash::make('StaraSifra1!'),
        ]);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email])
            ->assertStatus(200);

        Mail::assertSent(ResetSifre::class);

        $kod = $this->kodIzPoslatogMejla($korisnik->email);

        $odgovor = $this->postJson('/potvrdi-kod-reset', [
            'email' => $korisnik->email,
            'kod' => $kod,
        ])->assertStatus(200);

        $token = $odgovor->json('token');
        $this->assertNotEmpty($token);

        $this->postJson('/reset-sifre', [
            'email' => $korisnik->email,
            'token' => $token,
            'sifra' => 'NovaSifra1!',
            'sifra_potvrda' => 'NovaSifra1!',
        ])->assertStatus(200);

        $this->assertTrue(Hash::check('NovaSifra1!', $korisnik->fresh()->sifra));
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $korisnik->email]);
    }

    public function test_kod_se_ponistava_posle_pet_pogresnih_pokusaja(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'korisnik@pmf.edu.rs']);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email]);
        $tacanKod = $this->kodIzPoslatogMejla($korisnik->email);
        $pogresan = $tacanKod === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/potvrdi-kod-reset', [
                'email' => $korisnik->email,
                'kod' => $pogresan,
            ])->assertStatus(422);
        }

        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $korisnik->email]);

        // Ni tacan kod vise ne prolazi jer je zapis obrisan.
        $this->postJson('/potvrdi-kod-reset', [
            'email' => $korisnik->email,
            'kod' => $tacanKod,
        ])->assertStatus(422);
    }

    public function test_istekao_kod_ne_prolazi(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'korisnik@pmf.edu.rs']);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email]);
        $kod = $this->kodIzPoslatogMejla($korisnik->email);

        DB::table('password_reset_tokens')
            ->where('email', $korisnik->email)
            ->update(['created_at' => Carbon::now()->subMinutes(KodZaPotvrdu::TRAJANJE_MINUTA + 1)]);

        $this->postJson('/potvrdi-kod-reset', [
            'email' => $korisnik->email,
            'kod' => $kod,
        ])->assertStatus(422);
    }

    public function test_nova_sifra_bez_potvrdjenog_koda_ne_prolazi(): void
    {
        Mail::fake();
        $korisnik = Korisnik::factory()->gost()->create([
            'email' => 'korisnik@pmf.edu.rs',
            'sifra' => Hash::make('StaraSifra1!'),
        ]);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email]);
        $kod = $this->kodIzPoslatogMejla($korisnik->email);

        // Kod se salje kao token, preskacuci korak potvrde.
        $this->postJson('/reset-sifre', [
            'email' => $korisnik->email,
            'token' => $kod,
            'sifra' => 'NovaSifra1!',
            'sifra_potvrda' => 'NovaSifra1!',
        ])->assertStatus(422);

        $this->assertTrue(Hash::check('StaraSifra1!', $korisnik->fresh()->sifra));
    }

    public function test_nepostojeci_korisnik_ne_otkriva_da_ga_nema(): void
    {
        Mail::fake();

        $this->postJson('/zatrazi-reset-sifre', ['email' => 'nepostojeci@pmf.edu.rs'])
            ->assertStatus(200);

        Mail::assertNothingSent();
    }

    public function test_mejl_sadrzi_kod_a_ne_link(): void
    {
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'korisnik@pmf.edu.rs']);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email]);

        $poruka = app('mailer')->getSymfonyTransport()->messages()[0]->getOriginalMessage();
        $html = $poruka->getHtmlBody();
        $tekst = $poruka->getTextBody();

        $this->assertNotEmpty($tekst, 'Poruka mora imati text/plain deo.');
        $this->assertStringNotContainsStringIgnoringCase('<a href', $html, 'HTML ne sme sadrzati link.');
        $this->assertStringNotContainsStringIgnoringCase('http://', $tekst);
        $this->assertStringNotContainsStringIgnoringCase('https://', $tekst);
        $this->assertMatchesRegularExpression('/\b\d{6}\b/', $tekst, 'Poruka mora sadrzati sestocifreni kod.');
    }

    public function test_subject_pocinje_kodom(): void
    {
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'korisnik@pmf.edu.rs']);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email]);

        $kod = $this->kodIzPoslatogMejla($korisnik->email);
        $subject = app('mailer')->getSymfonyTransport()->messages()[0]
            ->getOriginalMessage()->getSubject();

        $this->assertStringStartsWith($kod, $subject, 'Kod mora biti na pocetku subjecta.');
        $this->assertStringContainsString('ПМФ Архив', $subject);
    }

    public function test_telo_poruke_je_na_cirilici(): void
    {
        $korisnik = Korisnik::factory()->gost()->create(['email' => 'korisnik@pmf.edu.rs']);

        $this->postJson('/zatrazi-reset-sifre', ['email' => $korisnik->email]);

        $poruka = app('mailer')->getSymfonyTransport()->messages()[0]->getOriginalMessage();

        foreach ([$poruka->getTextBody(), $poruka->getHtmlBody()] as $telo) {
            $this->assertMatchesRegularExpression('/\p{Cyrillic}/u', $telo, 'Telo mora sadrzati cirilicu.');
            $this->assertStringNotContainsString('Zdravo', $telo, 'Zaostao latinicni tekst.');
            $this->assertStringNotContainsString('Kod važi', $telo, 'Zaostao latinicni tekst.');
        }
    }
}
