<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Ručna verifikacija: kada kod ne stigne mejlom (karantin na fakultetskom
 * serveru), korisnik šalje zahtev, a administrator ga odobrava.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('korisnik', function (Blueprint $tabela) {
            $tabela->timestamp('rucna_verifikacija_zatrazena')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('korisnik', function (Blueprint $tabela) {
            $tabela->dropColumn('rucna_verifikacija_zatrazena');
        });
    }
};
