import { useEffect, useRef, useState } from "react";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import { MdVerified } from "react-icons/md";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import PotvrdaVerifikacijeKodom from "./PotvrdaVerifikacijeKodom";
import { KLASE_POLJA } from "../PomocniAlati/klaseFormi";

export default function VerifikacijaDialog({podesiPrikazDialoga}) {

    const [unetaMailAdresa, podesiUnetuMailAdresu] = useState("");
    const [statusVerifikacije, podesiStatusVerifikacije] = useState({
        verifikovan: false,
        statusVerifikacije: undefined
    });
    const [ucitavaSe, podesiUcitaveSe] = useState(false);
    const [cekaKod, podesiCekaKod] = useState(false);
    const [saljeKod, podesiSaljeKod] = useState(false);
    const zaustaviPrviRender = useRef(false);

    useEffect(()=>{
        if (!zaustaviPrviRender.current) {
            zaustaviPrviRender.current = true;
            return;
        }

        // Promena mejla ponistava kod koji je bio u toku.
        podesiCekaKod(false);

        const proveriVerifikaciju = async () => {
            podesiUcitaveSe(true)
            try{
                podesiStatusVerifikacije(await ServisKorisnika.statusVerifikacije(unetaMailAdresa));
            } catch (greska) {

            } finally {
                podesiUcitaveSe(false)
            }
        };

        if(unetaMailAdresa.endsWith("@" + import.meta.env.VITE_STUDENTSKI_EMAIL)){
            proveriVerifikaciju();
        } else {
            prikaziToastNotifikaciju("Email mora biti studentski (" + import.meta.env.VITE_STUDENTSKI_EMAIL + ")", TipToastNotifikacije.Greska);
            podesiStatusVerifikacije({
                verifikovan: false,
                statusVerifikacije: undefined
            })
            return;
        }
    }, [unetaMailAdresa])

    const posaljiKod = async () => {
        podesiSaljeKod(true);
        try {
            if (await ServisKorisnika.verifikujKorisnika(unetaMailAdresa)) {
                podesiCekaKod(true);
            }
        } finally {
            podesiSaljeKod(false);
        }
    }

    const dugmeVerifikacije = (tekst) => (
        <button
            type="button"
            className="min-h-11 cursor-pointer rounded-dugme bg-akcija-objavi px-5 font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={posaljiKod}
            disabled={saljeKod}
        >
            {saljeKod ? 'Slanje...' : tekst}
        </button>
    );

    const redStatusa = (bojaTeksta, tekst, tekstDugmeta) => (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className={`flex items-center gap-2 font-bold ${bojaTeksta}`}>
                <MdVerified size={30} aria-hidden="true" className="shrink-0" />
                {tekst}
            </div>
            {!cekaKod && dugmeVerifikacije(tekstDugmeta)}
        </div>
    );

    const prikazStatusa = () => {
        const { verifikovan, statusVerifikacije: opis } = statusVerifikacije;
        if (opis === undefined) return null;
        if (!opis) return redStatusa('text-tekst-2', 'Korisnik nije verifikovan', 'Verifikuj se');
        if (verifikovan) return redStatusa('text-uspeh', `Verifikacija važi do: ${opis}`, 'Produži verifikaciju');
        if (opis == "Korisnik se ne nalazi u bazi podataka") return redStatusa('text-tekst-2', opis, 'Verifikuj se');
        return redStatusa('text-greska', `Verifikacija je istekla: ${opis}`, 'Produži verifikaciju');
    };

    return(
        <div className="flex w-full flex-col gap-4 sm:w-[30rem]">
            <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-sitno font-bold">
                    Unesite PMF mail adresu:
                </label>
                <input
                    type="email"
                    id="email"
                    value={unetaMailAdresa}
                    onChange={(e) => {
                        podesiUnetuMailAdresu(e.target.value);
                    }}
                    className={KLASE_POLJA}
                    placeholder={"ime.prezime@" + import.meta.env.VITE_STUDENTSKI_EMAIL}
                />
            </div>
            <div aria-live="polite">
                {ucitavaSe ? (
                    <div className="flex items-center justify-center gap-2 font-bold">
                        <div className="h-6 w-6 animate-spin rounded-full border-t-2 border-b-2 border-tekst" />
                        Proveravam verifikaciju...
                    </div>
                ) : prikazStatusa()}
            </div>

            {cekaKod && (
                <div className="border-t border-linija pt-4">
                    <PotvrdaVerifikacijeKodom
                        email={unetaMailAdresa}
                        naPonovnoSlanje={posaljiKod}
                        naUspeh={(noviStatus) => {
                            podesiStatusVerifikacije(noviStatus);
                            podesiCekaKod(false);
                        }}
                    />
                </div>
            )}

        </div>
    )
}
