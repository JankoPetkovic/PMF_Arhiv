<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Materijali koje šalju gosti i neverifikovani korisnici. Čekaju da ih admin pregleda na /admin/materijali;
 * do tada je fajl na privatnom disku. Red sadrži ili fajl ili vezu ka Google Drive-u.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('poslati_materijal', function (Blueprint $tabela) {
            $tabela->id('poslati_materijal_id');
            $tabela->string('naziv')->nullable();
            $tabela->string('putanja')->nullable();
            $tabela->string('vrsta_fajla', 150)->nullable();
            $tabela->unsignedBigInteger('velicina')->default(0);
            $tabela->string('veza', 500)->nullable();
            // Podaci koje je pošiljalac izabrao; admin ih dopunjava pri odobravanju. Bez stranih ključeva,
            // jer brisanje predmeta ili naloga ne sme da zapne zbog reda koji samo čeka pregled.
            $tabela->unsignedBigInteger('smer_id');
            $tabela->unsignedBigInteger('predmet_id')->nullable();
            $tabela->unsignedBigInteger('tip_materijala_id')->nullable();
            $tabela->unsignedBigInteger('podtip_materijala_id')->nullable();
            $tabela->string('skolska_godina', 20)->nullable();
            $tabela->unsignedBigInteger('korisnik_id')->nullable()->index();
            $tabela->timestamp('poslato')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('poslati_materijal');
    }
};
