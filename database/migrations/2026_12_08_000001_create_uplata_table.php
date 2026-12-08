<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Dobrovoljni prilozi koje admin ručno upisuje sa izvoda banke (za godišnji cilj na /podrzi).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('uplata', function (Blueprint $table) {
            $table->increments('uplata_id');
            $table->unsignedInteger('iznos');
            $table->date('datum')->index();
            // Ime koje se prikazuje na /podrzi; null = anonimno.
            $table->string('darodavac', 60)->nullable();
            $table->unsignedInteger('korisnik_id')->nullable();
            $table->timestamps();

            $table->foreign('korisnik_id')->references('korisnik_id')->on('korisnik')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('uplata');
    }
};
