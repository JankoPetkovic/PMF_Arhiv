<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Akademski kalendar jedne školske godine: PDF i datumi ispitnih rokova (vidi App\Services\IspitniRok). */
class IspitniKalendar extends Model
{
    protected $table = 'ispitni_kalendar';

    protected $primaryKey = 'kalendar_id';

    public $timestamps = false;

    protected $fillable = ['skolska_godina', 'pdf', 'rokovi', 'azurirano'];

    protected $casts = [
        'rokovi' => 'array',
        'azurirano' => 'datetime',
    ];

    /** "2026/27" */
    public function naziv(): string
    {
        return $this->skolska_godina . '/' . substr((string) ($this->skolska_godina + 1), -2);
    }

    public function pdfAdresa(): ?string
    {
        // Fajl je u public/kalendari (disk "kalendari"); relativna adresa ne zavisi od APP_URL.
        return $this->pdf ? '/kalendari/' . $this->pdf : null;
    }
}
