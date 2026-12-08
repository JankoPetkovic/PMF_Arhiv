<?php

namespace Tests\Feature;

use App\Models\Korisnik;
use App\Models\Materijal;
use App\Models\Poseta;
use App\Models\Uplata;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KontrolerAnalitikeTest extends TestCase
{
    use RefreshDatabase;

    public function test_analitika_je_skrivena_od_gosta_i_obicnog_korisnika(): void
    {
        $this->get('/analitika')->assertNotFound();
        $this->actingAs(Korisnik::factory()->gost()->create())->get('/analitika')->assertNotFound();
        $this->post('/podrzi/uplate', ['iznos' => 500, 'datum' => now()->toDateString()])->assertNotFound();
        $this->assertSame(0, Uplata::count());
    }

    public function test_admin_vidi_analitiku(): void
    {
        $this->get('/');
        $this->get('/podrzi');

        $this->actingAs(Korisnik::factory()->admin()->create())
            ->get('/analitika?dani=7')
            ->assertOk()
            ->assertInertia(fn (Assert $strana) => $strana
                ->component('Analitika', false)
                ->missing('donacije')
                ->missing('uplate')
                ->where('dani', 7)
                ->has('poDanima', 7)
                ->where('ukupno.posete', 2)
                ->where('ukupno.posetioci', 1)
                ->has('topStranice', 2));
    }

    public function test_bele_se_posete_ali_ne_botovi_json_ni_analitika(): void
    {
        $this->get('/');
        $this->withHeaders(['User-Agent' => 'Googlebot/2.1'])->get('/');
        $this->getJson('/komentari?predmet_id=1');
        $this->actingAs(Korisnik::factory()->admin()->create())->get('/analitika');

        $this->assertSame(1, Poseta::count());
        $this->assertSame('/', Poseta::first()->putanja);
    }

    public function test_brisu_se_posete_starije_od_godinu_dana(): void
    {
        $red = fn ($datum) => Poseta::create([
            'vrsta' => 'stranica', 'datum' => $datum, 'putanja' => '/', 'posetilac' => str_repeat('a', 16), 'uredjaj' => 'racunar',
        ]);
        $red(now()->subDays(Poseta::CUVA_SE_DANA + 1)->toDateString());
        $red(now()->subDays(Poseta::CUVA_SE_DANA - 1)->toDateString());
        $red(now()->toDateString());

        $this->artisan('model:prune', ['--model' => [Poseta::class]])->assertSuccessful();

        $this->assertSame(2, Poseta::count());
    }

    public function test_preuzimanje_se_broji(): void
    {
        $materijal = Materijal::factory()->create();

        $this->post('/materijal/' . $materijal->materijal_id . '/preuzeto')->assertNoContent();
        $this->post('/materijal/999999/preuzeto')->assertNoContent();

        $this->assertSame(1, Poseta::where('vrsta', 'preuzimanje')->where('materijal_id', $materijal->materijal_id)->count());
    }

    public function test_admin_upisuje_uplatu_i_ona_ulazi_u_godisnji_cilj(): void
    {
        config(['donacije.cilj' => 7000]);
        $admin = Korisnik::factory()->admin()->create();

        $this->actingAs($admin)
            ->post('/podrzi/uplate', ['iznos' => 1500, 'datum' => now()->toDateString(), 'darodavac' => 'Ana'])
            ->assertRedirect();
        $this->actingAs($admin)
            ->post('/podrzi/uplate', ['iznos' => 0, 'datum' => now()->addDay()->toDateString()])
            ->assertSessionHasErrors(['iznos', 'datum']);
        Uplata::create(['iznos' => 9999, 'datum' => now()->subYear()->toDateString()]);

        $this->actingAs($admin)->get('/podrzi')->assertInertia(fn (Assert $strana) => $strana
            ->has('uplate', 1)
            ->where('cilj.cilj', 7000)
            ->where('cilj.prikupljeno', 1500)
            ->where('cilj.broj_uplata', 1)
            ->where('cilj.poslednje.0.darodavac', 'Ana'));

        auth()->logout();
        $this->get('/podrzi')->assertInertia(fn (Assert $strana) => $strana->where('uplate', null));

        $id = Uplata::where('iznos', 1500)->value('uplata_id');
        $this->actingAs($admin)->delete("/podrzi/uplate/{$id}")->assertRedirect();
        $this->assertSame(1, Uplata::count());
    }
}
