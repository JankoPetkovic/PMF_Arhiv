<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Otisak sadržaja fajla (SHA-256), po kome se prepoznaje da isti fajl već postoji. Nije jedinstven, jer isti
 * fajl sme da stoji na više predmeta. Za ranije dodate fajlove ga računa `php artisan materijali:otisci`.
 */
return new class extends Migration
{
    private const TABELE = ['materijal', 'poslati_materijal'];

    public function up(): void
    {
        foreach (self::TABELE as $naziv) {
            Schema::table($naziv, fn (Blueprint $tabela) => $tabela->char('otisak', 64)->nullable()->index());
        }
    }

    public function down(): void
    {
        foreach (self::TABELE as $naziv) {
            Schema::table($naziv, function (Blueprint $tabela) {
                $tabela->dropIndex(['otisak']);
                $tabela->dropColumn('otisak');
            });
        }
    }
};
