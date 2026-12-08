<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Oznaka da je korisnik obrisao nalog (lični podaci su tada već izbrisani).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('korisnik', function (Blueprint $table) {
            $table->timestamp('datum_brisanja_naloga')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('korisnik', function (Blueprint $table) {
            $table->dropColumn('datum_brisanja_naloga');
        });
    }
};
