import React from "react";
import { MdVerified } from "react-icons/md";

export default function StatusVerifikacije({ statusVerifikacije, produziVerifikaciju, saljeKod, cekaKod }) {
    const opis = statusVerifikacije?.statusVerifikacije;

    const prikaz = (bojaIvice, bojaTeksta, tekst, tekstDugmeta) => (
        <div className={`flex flex-wrap items-center justify-between gap-2.5 rounded-pregrada border-2 px-3.5 py-3 ${bojaIvice}`}>
            <div className={`flex min-w-0 items-center gap-2.5 font-bold ${bojaTeksta}`}>
                <MdVerified size={28} aria-hidden="true" className="shrink-0" />
                {tekst}
            </div>
            {!cekaKod && (
                <button
                    type="button"
                    className="min-h-11 cursor-pointer rounded-dugme border-2 border-tekst px-4 text-sitno font-bold disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={produziVerifikaciju}
                    disabled={saljeKod}
                >
                    {saljeKod ? 'Slanje...' : tekstDugmeta}
                </button>
            )}
        </div>
    );

    if (!opis) {
        return prikaz('border-greska', 'text-greska', 'Korisnik nije verifikovan', 'Verifikuj se');
    }
    if (statusVerifikacije.verifikovan) {
        return prikaz('border-uspeh', 'text-uspeh', `Verifikacija važi do: ${opis}`, 'Produži verifikaciju');
    }
    if (opis === "Korisnik se ne nalazi u bazi podataka") {
        return prikaz('border-linija-polja', 'text-tekst-2', opis, 'Verifikuj se');
    }
    return prikaz('border-greska', 'text-greska', `Verifikacija je istekla: ${opis}`, 'Produži verifikaciju');
}
