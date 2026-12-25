<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Javlja pošiljaocu da je admin odobrio materijal koji je poslao. */
class MaterijalObjavljen extends Mailable
{
    public function __construct(public string $naziv, public string $predmet, public string $adresa)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'PMF Arhiv: tvoj materijal je objavljen');
    }

    public function content(): Content
    {
        return new Content(view: 'materijalObjavljen');
    }
}
