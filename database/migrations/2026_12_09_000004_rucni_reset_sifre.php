<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Reset šifre uz odobrenje administratora, kada kod za reset ne stigne mejlom.
 * Token (u bazi samo njegov heš) vezuje odobrenje za pregledač iz kog je
 * zahtev poslat.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('korisnik', function (Blueprint $tabela) {
            $tabela->timestamp('reset_sifre_zatrazen')->nullable();
            $tabela->timestamp('reset_sifre_odobren')->nullable();
            $tabela->string('reset_sifre_token', 64)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('korisnik', function (Blueprint $tabela) {
            $tabela->dropColumn(['reset_sifre_zatrazen', 'reset_sifre_odobren', 'reset_sifre_token']);
        });
    }
};
