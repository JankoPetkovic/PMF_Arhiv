<?php

namespace Tests\Feature;

use App\Models\Departman;
use App\Models\NivoStudija;
use App\Models\Smer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RedosledSmerovaTest extends TestCase
{
    use RefreshDatabase;

    public function test_godina_iz_naziva(): void
    {
        $this->assertSame(2021, Smer::godinaAkreditacije('Biologija (2021)'));
        $this->assertSame(2021, Smer::godinaAkreditacije('Fizika (2021) - Modul Nastava fizike'));
        $this->assertSame(0, Smer::godinaAkreditacije('Hemija, modul Profesor hemije'));
    }

    public function test_najnoviji_smerovi_su_prvi_a_nivoi_ostaju_redom(): void
    {
        $departman = Departman::factory()->create();
        $osnovne = NivoStudija::factory()->create(['nivo_studija' => 'Osnovne']);
        $master = NivoStudija::factory()->create(['nivo_studija' => 'Master']);

        $smer = fn (string $naziv, NivoStudija $nivo) => Smer::factory()->create([
            'naziv_smera' => $naziv,
            'departman_id' => $departman->departman_id,
            'nivo_studija_id' => $nivo->getKey(),
        ]);

        $smer('Matematika', $osnovne);
        $smer('Matematika (2021)', $osnovne);
        $smer('Opsta matematika', $master);
        $smer('Matematika (2021) - Modul A', $master);
        $smer('Matematika (2027)', $osnovne);
        $smer('Matematika (2021) - Modul B', $master);

        $zaglavlje = Departman::zaZaglavlje()->firstWhere('departman_id', $departman->departman_id);
        $nazivi = fn (string $nivo) => collect($zaglavlje['nivo_studija'][$nivo])->pluck('naziv')->all();

        $this->assertSame(['Osnovne', 'Master'], array_keys($zaglavlje['nivo_studija']));
        $this->assertSame(['Matematika (2027)', 'Matematika (2021)', 'Matematika'], $nazivi('Osnovne'));
        $this->assertSame(['Matematika (2021) - Modul A', 'Matematika (2021) - Modul B', 'Opsta matematika'], $nazivi('Master'));
    }
}
