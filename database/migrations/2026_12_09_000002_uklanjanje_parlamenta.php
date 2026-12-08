<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Uklanjanje parlamenta i anketa: tabele, slike objava i uloga "Predstavnik parlamenta".
// PAŽNJA: briše sve objave i odgovore na ankete. Pre pokretanja napravite rezervnu kopiju baze.
return new class extends Migration
{
    public function up(): void
    {
        Schema::disableForeignKeyConstraints();
        foreach (['anketa_odgovor_stavka', 'anketa_odgovor', 'anketa_opcija', 'anketa_pitanje', 'anketa', 'parlament_objava'] as $tabela) {
            Schema::dropIfExists($tabela);
        }
        Schema::enableForeignKeyConstraints();

        $uloga = DB::table('tip_uloge_korisnika')->where('naziv', 'Predstavnik parlamenta')->value('id');
        if ($uloga !== null) {
            $gost = DB::table('tip_uloge_korisnika')->where('naziv', 'Gost')->value('id');
            if ($gost !== null) {
                DB::table('korisnik')->where('tip_uloge_korisnika_id', $uloga)->update(['tip_uloge_korisnika_id' => $gost]);
            }
            DB::table('tip_uloge_korisnika')->where('id', $uloga)->delete();
        }
    }

    public function down(): void
    {
        // Obrisani podaci se ne vraćaju; ceo feature je u git istoriji ako zatreba.
    }
};
