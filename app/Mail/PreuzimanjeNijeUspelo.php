<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Adminima: preuzimanje rasporeda ispita sa sajta PMF-a ne uspeva (komanda `rokovi:osvezi`). */
class PreuzimanjeNijeUspelo extends Mailable
{
    /**
     * @param list<string> $problemi opis problema
     * @param list<string> $greske   prvih nekoliko grešaka (adrese stranica koje nisu učitane)
     */
    public function __construct(public array $problemi, public array $greske, public string $rok)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'PMF Arhiv: preuzimanje rasporeda ispita ne uspeva');
    }

    public function content(): Content
    {
        return new Content(view: 'preuzimanjeNijeUspelo');
    }
}
