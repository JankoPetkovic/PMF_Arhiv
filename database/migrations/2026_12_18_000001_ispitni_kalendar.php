<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Akademski kalendar (ispitni rokovi) po školskoj godini. Admin ga unosi na /admin/kalendar:
 * PDF sa sajta fakulteta i datumi prijave i trajanja rokova. Upisuje se i kalendar za 2026/27.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ispitni_kalendar', function (Blueprint $tabela) {
            $tabela->id('kalendar_id');
            // Početna godina školske godine (2026 = 2026/27), isto što i idsg na sajtu PMF-a.
            $tabela->unsignedSmallInteger('skolska_godina')->unique();
            $tabela->string('pdf')->nullable();
            // [{naziv, idir, prijava: [od, do], trajanje: {prva_oas|prva_mas|starije: [od, do]}}]
            $tabela->json('rokovi');
            $tabela->timestamp('azurirano')->nullable();
        });

        $svi = fn ($od, $do) => ['prva_oas' => [$od, $do], 'prva_mas' => [$od, $do], 'starije' => [$od, $do]];
        DB::table('ispitni_kalendar')->insert([
            'skolska_godina' => 2026,
            'pdf' => null,
            'azurirano' => now(),
            'rokovi' => json_encode([
                ['naziv' => 'Decembarski', 'idir' => 2, 'prijava' => ['2026-12-17', '2026-12-20'], 'trajanje' => [
                    'starije' => ['2026-12-21', '2026-12-27'],
                ]],
                ['naziv' => 'Januarsko-februarski', 'idir' => 3, 'prijava' => ['2027-01-21', '2027-01-24'], 'trajanje' => [
                    'prva_oas' => ['2027-01-25', '2027-02-14'],
                    'prva_mas' => ['2027-02-01', '2027-02-14'],
                    'starije'  => ['2027-01-25', '2027-02-14'],
                ]],
                ['naziv' => 'Aprilski', 'idir' => 5, 'prijava' => ['2027-04-01', '2027-04-04'], 'trajanje' => $svi('2027-04-05', '2027-04-11')],
                ['naziv' => 'Junski 1', 'idir' => 7, 'prijava' => ['2027-06-03', '2027-06-06'], 'trajanje' => $svi('2027-06-07', '2027-06-27')],
                ['naziv' => 'Junski 2', 'idir' => 8, 'prijava' => ['2027-06-26', '2027-06-29'], 'trajanje' => $svi('2027-06-28', '2027-07-25')],
                ['naziv' => 'Septembarski 1', 'idir' => 9, 'prijava' => ['2027-08-19', '2027-08-22'], 'trajanje' => $svi('2027-08-23', '2027-09-12')],
                ['naziv' => 'Septembarski 2', 'idir' => 10, 'prijava' => ['2027-09-11', '2027-09-12'], 'trajanje' => $svi('2027-09-13', '2027-09-26')],
                ['naziv' => 'Oktobarski', 'idir' => 11, 'prijava' => ['2027-09-25', '2027-09-26'], 'trajanje' => $svi('2027-09-27', '2027-10-10')],
            ], JSON_UNESCAPED_UNICODE),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('ispitni_kalendar');
    }
};
