import { useState } from "react";
import ServisAnkete from "../../PomocniAlati/Servisi/ServisAnkete";
import { prikaziToastNotifikaciju } from "../../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../../PomocniAlati/TipToastNotifikacije";

export default function RezimeAnkete({ anketaId }) {
    const [otvoren, podesiOtvoren] = useState(false);
    const [rezime, podesiRezime] = useState(null);
    const [ucitava, podesiUcitava] = useState(false);

    const prebaci = async () => {
        if (otvoren) { podesiOtvoren(false); return; }
        podesiOtvoren(true);
        if (rezime) return;
        podesiUcitava(true);
        try {
            podesiRezime(await ServisAnkete.rezime(anketaId));
        } catch (_) {
            prikaziToastNotifikaciju("Greška pri učitavanju rezultata", TipToastNotifikacije.Greska);
            podesiOtvoren(false);
        } finally {
            podesiUcitava(false);
        }
    };

    return (
        <div>
            <button
                type="button"
                aria-expanded={otvoren}
                onClick={prebaci}
                className="min-h-11 cursor-pointer text-sitno font-bold underline"
            >
                {otvoren ? "Sakrij rezultate" : "Prikaži rezultate"}
            </button>

            {otvoren && (
                <div className="mt-1 rounded-pregrada border border-linija p-3">
                    {ucitava ? (
                        <p className="text-sitno text-tekst-2">Učitavanje...</p>
                    ) : rezime ? (
                        <>
                            <p className="mb-3 text-sitno text-tekst-2">Ukupno odgovora: <strong>{rezime.broj_odgovora}</strong></p>
                            <div className="flex flex-col gap-3">
                                {rezime.pitanja.map((p) => (
                                    <div key={p.pitanje_id}>
                                        <p className="mb-1 font-bold">{p.tekst}</p>
                                        {p.opcije.map((o) => {
                                            const pct = rezime.broj_odgovora ? Math.round((o.broj / rezime.broj_odgovora) * 100) : 0;
                                            return (
                                                <div key={o.opcija_id} className="mb-1">
                                                    <div className="flex justify-between gap-3 text-sitno">
                                                        <span>{o.tekst}</span>
                                                        <b className="shrink-0 tabular-nums">{o.broj} ({pct}%)</b>
                                                    </div>
                                                    <div aria-hidden="true" className="h-3 overflow-hidden rounded-dugme bg-linija">
                                                        <div className="h-full bg-parlament" style={{ width: `${pct}%` }} />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {p.slobodni && p.slobodni.length > 0 && (
                                            <ul className="mt-1 list-inside list-disc space-y-0.5 text-sitno">
                                                {p.slobodni.map((s, i) => <li key={i}>{s}</li>)}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : null}
                </div>
            )}
        </div>
    );
}
