import { useState, useEffect } from "react";
import PretragaMaterijala from "./Alati/PretragaMaterijala";
import KarticaMaterijala from "./KarticaMaterijala";

export default function PrikazMaterijala({ materijali: inicijalniMaterijali, tekst = "", prikaziInternuPretragu = true }) {
    const [materijali, podesiMaterijale] = useState(inicijalniMaterijali);

    // Sinhronizuj lokalno stanje kad se prosleđena lista promeni (npr. posle
    // osvežavanja nakon dodavanja/izmene/brisanja materijala).
    useEffect(() => {
        podesiMaterijale(inicijalniMaterijali);
    }, [inicijalniMaterijali]);

    const imaMaterijala = Array.isArray(materijali) && materijali.length !== 0;

    return (
        <section className="mb-4 flex w-full flex-col gap-4">
            {(tekst || prikaziInternuPretragu) && (
                // Na telefonu je pretraga iznad naslova.
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    {tekst && (
                        <h1 className="self-start rounded-lg bg-staklo px-3.5 py-2 text-2xl leading-tight text-tekst sm:self-auto sm:text-h2">
                            {tekst}
                        </h1>
                    )}
                    {prikaziInternuPretragu && (
                        <PretragaMaterijala
                            klase="w-full sm:ml-auto sm:max-w-140 sm:flex-1 sm:basis-60"
                            podesiRezultate={podesiMaterijale}
                            inicijalniMaterijali={inicijalniMaterijali}
                        />
                    )}
                </div>
            )}

            {imaMaterijala ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(206px,1fr))] sm:gap-4">
                    {materijali.map((m) => (
                        <KarticaMaterijala materijal={m} key={m.materijal_id} />
                    ))}
                </div>
            ) : (
                <p className="rounded-pregrada bg-staklo p-5 text-tekst">Nema rezultata pretrage.</p>
            )}
        </section>
    );
}
