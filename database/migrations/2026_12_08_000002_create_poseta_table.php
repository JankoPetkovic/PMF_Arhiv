<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Posete stranicama i preuzimanja, za analitiku na /dashboard.
// Bez kolačića i bez IP adrese: posetilac je dnevni otisak (heš) koji se menja svakog dana.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('poseta', function (Blueprint $table) {
            $table->bigIncrements('poseta_id');
            $table->string('vrsta', 12)->default('stranica'); // stranica | preuzimanje
            $table->date('datum');
            $table->timestamp('vreme')->useCurrent();
            $table->string('putanja', 191);
            $table->unsignedInteger('materijal_id')->nullable()->index();
            $table->char('posetilac', 16);
            $table->unsignedInteger('korisnik_id')->nullable();
            $table->string('izvor', 100)->nullable();
            $table->string('uredjaj', 8);

            $table->index(['vrsta', 'datum']);
            $table->index(['datum', 'posetilac']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('poseta');
    }
};
