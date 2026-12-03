<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

use App\Support\KodZaPotvrdu;

class Verifikacija extends Mailable
{
    use Queueable, SerializesModels;

    public string $mejlKorisnika;

    public string $kod;

    /**
     * Create a new message instance.
     */
    public function __construct($mejlKorisnika, $kod)
    {
        $this->mejlKorisnika = $mejlKorisnika;
        $this->kod = $kod;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->kod . ' — код за потврду мејла (ПМФ Архив)',
            replyTo: [new Address('jankopetkovic@pmf-arhiv.com', 'ПМФ Архив подршка')],
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'verifikacija',
            text: 'verifikacijaTekst',
            with:[
                'ime' => $this->mejlKorisnika,
                'kod' => $this->kod,
                'trajanje' => KodZaPotvrdu::TRAJANJE_MINUTA,
            ]
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
