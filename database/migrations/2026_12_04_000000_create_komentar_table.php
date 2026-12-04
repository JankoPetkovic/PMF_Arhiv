<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('komentar', function (Blueprint $table) {
            $table->increments('komentar_id');
            // Popunjeno je tačno jedno: komentar je ili o predmetu ili o materijalu.
            $table->unsignedInteger('predmet_id')->nullable();
            $table->unsignedInteger('materijal_id')->nullable();
            $table->unsignedInteger('korisnik_id');
            $table->string('telo', 1000);
            $table->timestamp('datum')->default(DB::raw('CURRENT_TIMESTAMP'));
            $table->foreign('predmet_id')
                  ->references('predmet_id')->on('predmet')
                  ->cascadeOnDelete()->cascadeOnUpdate();
            $table->foreign('materijal_id')
                  ->references('materijal_id')->on('materijal')
                  ->cascadeOnDelete()->cascadeOnUpdate();
            $table->foreign('korisnik_id')
                  ->references('korisnik_id')->on('korisnik')
                  ->cascadeOnDelete()->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('komentar');
    }
};
