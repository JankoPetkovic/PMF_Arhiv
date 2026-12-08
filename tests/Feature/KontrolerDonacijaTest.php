<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KontrolerDonacijaTest extends TestCase
{
    use RefreshDatabase;

    public function test_bez_podesavanja_stranica_je_iskljucena(): void
    {
        config(['donacije.racun' => null, 'donacije.primalac' => null]);

        $this->get('/podrzi')
            ->assertOk()
            ->assertInertia(fn (Assert $strana) => $strana
                ->component('Podrzi', false)
                ->where('donacije', null)
                ->where('donacijeUkljucene', false));
    }

    public function test_racun_sa_crticama_se_dopunjuje_na_18_cifara(): void
    {
        config([
            'donacije.racun' => '160-123456-78',
            'donacije.primalac' => 'Pera | Perić',
            'donacije.svrha' => 'Podrška PMF Arhivu',
            'donacije.sifra_placanja' => '289',
        ]);

        $this->get('/podrzi')
            ->assertOk()
            ->assertInertia(fn (Assert $strana) => $strana
                ->component('Podrzi', false)
                ->where('donacijeUkljucene', true)
                ->where('donacije.racun', '160000000012345678')
                ->where('donacije.racun_prikaz', '160-0000000123456-78')
                ->where('donacije.primalac', 'Pera   Perić'));
    }

    public function test_neispravan_racun_iskljucuje_stranicu(): void
    {
        config(['donacije.racun' => '160-12-3', 'donacije.primalac' => 'Pera Perić']);

        $this->get('/podrzi')
            ->assertInertia(fn (Assert $strana) => $strana->where('donacije', null));
    }
}
