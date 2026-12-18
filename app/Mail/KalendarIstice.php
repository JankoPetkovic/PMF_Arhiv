<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Podsetnik adminima da unesu novi akademski kalendar (komanda `rokovi:podsetnik`). */
class KalendarIstice extends Mailable
{
    public function __construct(public string $poslednjiDan, public string $adresa)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'PMF Arhiv: unesite novi akademski kalendar');
    }

    public function content(): Content
    {
        return new Content(view: 'kalendarIstice');
    }
}
