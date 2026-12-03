<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('password_reset_tokens', function (Blueprint $table) {
            // Broj pogresnih pokusaja unosa koda; posle limita se zapis brise.
            $table->unsignedTinyInteger('pokusaji')->default(0)->after('token');
            // Postaje true kada korisnik unese ispravan kod. Tek tada je
            // dozvoljeno postavljanje nove sifre.
            $table->boolean('potvrdjen')->default(false)->after('pokusaji');
        });

        Schema::create('verifikacioni_kodovi', function (Blueprint $table) {
            $table->id();
            $table->string('email')->unique();
            $table->string('kod');
            $table->unsignedTinyInteger('pokusaji')->default(0);
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('password_reset_tokens', function (Blueprint $table) {
            $table->dropColumn(['pokusaji', 'potvrdjen']);
        });

        Schema::dropIfExists('verifikacioni_kodovi');
    }
};
