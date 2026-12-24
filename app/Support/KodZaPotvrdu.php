<?php

namespace App\Support;

/**
 * Sestocifreni kod koji se salje mejlom umesto linka.
 *
 * Mejlovi sa dugmetom koje vodi na formu za unos sifre Microsoft Defender
 * svrstava u "Phish" i stavlja u karantin. Kod u telu poruke nema URL,
 * pa nema ni provere reputacije linka ni neslaganja teksta i href-a.
 */
final class KodZaPotvrdu
{
    /** Koliko minuta kod vazi. */
    public const TRAJANJE_MINUTA = 15;

    /** Koliko pogresnih unosa se toleruse pre nego sto se kod ponisti. */
    public const MAKS_POKUSAJA = 5;

    /** Koliko sekundi mora da prodje pre slanja novog koda na istu adresu. */
    public const PAUZA_SEKUNDI = 60;

    /**
     * Nasumican sestocifreni kod, sa vodecim nulama ako zatreba.
     */
    public static function generisi(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    /**
     * Kod se u bazi nikada ne cuva u citljivom obliku.
     */
    public static function hesiraj(string $kod): string
    {
        return hash('sha256', $kod);
    }

    /**
     * Poredjenje otporno na merenje vremena.
     */
    public static function odgovara(string $sacuvaniHes, string $uneti): bool
    {
        return hash_equals($sacuvaniHes, self::hesiraj($uneti));
    }

    /**
     * Uklanja razmake i crtice koje korisnik zalepi iz mejla ("123 456").
     */
    public static function normalizuj(?string $uneti): string
    {
        return preg_replace('/\D/', '', (string) $uneti) ?? '';
    }
}
