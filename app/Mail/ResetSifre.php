<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

use App\Support\KodZaPotvrdu;

class ResetSifre extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        private string $mejlKorisnika,
        private string $kod
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->kod . ' — код за ресетовање шифре (ПМФ Архив)',
            replyTo: [new Address('jankopetkovic@pmf-arhiv.com', 'ПМФ Архив подршка')],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'reset-sifre',
            text: 'reset-sifre-tekst',
            with: [
                'mejl' => $this->mejlKorisnika,
                'kod' => $this->kod,
                'trajanje' => KodZaPotvrdu::TRAJANJE_MINUTA,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
