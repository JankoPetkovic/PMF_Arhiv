import { useState } from "react";
import { usePage } from "@inertiajs/react";
import { FaCheckCircle } from "react-icons/fa";
import ServisAnkete from "../../PomocniAlati/Servisi/ServisAnkete";
import { prikaziToastNotifikaciju } from "../../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../../PomocniAlati/TipToastNotifikacije";
import { KLASE_POLJA, GLAVNO_DUGME } from "../../PomocniAlati/klaseFormi";

export default function AnketaForma({ anketa }) {
    const { ulogovanKorisnik } = usePage().props;

    const [identitet, podesiIdentitet] = useState({
        ime: ulogovanKorisnik?.ime ?? "",
        prezime: ulogovanKorisnik?.prezime ?? "",
        email: ulogovanKorisnik?.korisnicki_email ?? "",
        broj_indeksa: ulogovanKorisnik?.broj_indeksa ?? "",
    });

    // odgovori[pitanje_id] = { opcija_ids: number[], slobodan_tekst: string, drugo: string }
    const [odgovori, podesiOdgovore] = useState(() => {
        const init = {};
        (anketa.pitanja ?? []).forEach((p) => {
            init[p.pitanje_id] = { opcija_ids: [], slobodan_tekst: "", drugo: "" };
        });
        return init;
    });

    const kljucPopunjeno = `anketa_popunjena_${anketa.anketa_id}`;
    const [salje, podesiSalje] = useState(false);
    // Već popunjeno = backend zna za ulogovanog, ili lokalno zapamćeno (gosti),
    // ali samo ako anketa NE dozvoljava više popunjavanja.
    const [poslato, podesiPoslato] = useState(() =>
        !anketa.dozvoli_vise &&
        (anketa.vec_popunjeno || (typeof window !== "undefined" && !!localStorage.getItem(kljucPopunjeno)))
    );

    const azurirajOdgovor = (pid, izmene) =>
        podesiOdgovore((prev) => ({ ...prev, [pid]: { ...prev[pid], ...izmene } }));

    const izaberiJedan = (pid, opcijaId) => azurirajOdgovor(pid, { opcija_ids: [opcijaId] });
    const prebaciVise = (pid, opcijaId) => {
        const trenutni = odgovori[pid].opcija_ids;
        const novi = trenutni.includes(opcijaId)
            ? trenutni.filter((x) => x !== opcijaId)
            : [...trenutni, opcijaId];
        azurirajOdgovor(pid, { opcija_ids: novi });
    };

    const posalji = async () => {
        if (!identitet.ime.trim() || !identitet.prezime.trim() || !identitet.email.trim() || !identitet.broj_indeksa.trim()) {
            prikaziToastNotifikaciju("Popunite ime, prezime, email i broj indeksa.", TipToastNotifikacije.Info);
            return;
        }
        podesiSalje(true);
        try {
            const payload = {
                ...identitet,
                odgovori: (anketa.pitanja ?? []).map((p) => {
                    const o = odgovori[p.pitanje_id];
                    // Za choice: slobodan_tekst nosi "Drugo"; za slobodan tip nosi sam unos.
                    const slobodan = p.tip === "slobodan" ? o.slobodan_tekst : (p.dozvoli_drugo ? o.drugo : "");
                    return {
                        pitanje_id: p.pitanje_id,
                        opcija_ids: p.tip === "slobodan" ? [] : o.opcija_ids,
                        slobodan_tekst: slobodan,
                    };
                }),
            };
            await ServisAnkete.posaljiOdgovor(anketa.anketa_id, payload);
            if (!anketa.dozvoli_vise && typeof window !== "undefined") {
                localStorage.setItem(kljucPopunjeno, "1");
            }
            podesiPoslato(true);
        } catch (_) {
        } finally {
            podesiSalje(false);
        }
    };

    if (poslato) {
        return (
            <p role="status" className="flex items-center gap-2 rounded-pregrada border-2 border-uspeh p-4 font-bold text-uspeh">
                <FaCheckCircle size={18} aria-hidden="true" className="shrink-0" /> Popunili ste ovu anketu. Hvala!
            </p>
        );
    }

    if (anketa.istekla) {
        return (
            <p className="rounded-pregrada border border-linija p-4 text-tekst-2">
                Rok za popunjavanje ankete je istekao.
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-4 rounded-pregrada border-2 border-parlament p-4">
            <div>
                <h3 className="text-h3">{anketa.naslov || "Anketa"}</h3>
                {anketa.rok_trajanja && (
                    <p className="text-sitno text-tekst-2">
                        Rok: {new Date(anketa.rok_trajanja).toLocaleString("sr-RS")}
                    </p>
                )}
            </div>

            {/* Pitanja */}
            {(anketa.pitanja ?? []).map((p) => (
                <fieldset key={p.pitanje_id} className="min-w-0">
                    <legend className="mb-1.5 font-bold">
                        {p.tekst} {p.obavezno && <span className="text-greska">*</span>}
                    </legend>

                    {p.tip === "slobodan" ? (
                        <textarea
                            rows={2}
                            aria-label={p.tekst}
                            value={odgovori[p.pitanje_id].slobodan_tekst}
                            onChange={(e) => azurirajOdgovor(p.pitanje_id, { slobodan_tekst: e.target.value })}
                            className="w-full resize-y rounded-polje border border-linija-polja bg-list px-3 py-2"
                            placeholder="Vaš odgovor"
                        />
                    ) : (
                        <div className="flex flex-col">
                            {p.opcije.map((o) => (
                                <label key={o.opcija_id} className="flex min-h-11 cursor-pointer items-center gap-2.5">
                                    <input
                                        type={p.tip === "visestruki" ? "checkbox" : "radio"}
                                        name={`pitanje_${p.pitanje_id}`}
                                        checked={odgovori[p.pitanje_id].opcija_ids.includes(o.opcija_id)}
                                        onChange={() =>
                                            p.tip === "visestruki"
                                                ? prebaciVise(p.pitanje_id, o.opcija_id)
                                                : izaberiJedan(p.pitanje_id, o.opcija_id)
                                        }
                                        className="h-5 w-5 shrink-0 cursor-pointer accent-parlament"
                                    />
                                    {o.tekst}
                                </label>
                            ))}
                            {p.dozvoli_drugo && (
                                <input
                                    type="text"
                                    aria-label="Drugi odgovor"
                                    value={odgovori[p.pitanje_id].drugo}
                                    onChange={(e) => azurirajOdgovor(p.pitanje_id, { drugo: e.target.value })}
                                    placeholder="Drugo..."
                                    className={KLASE_POLJA}
                                />
                            )}
                        </div>
                    )}
                </fieldset>
            ))}

            {/* Identitet */}
            <div className="grid grid-cols-1 gap-2.5 border-t border-linija pt-4 sm:grid-cols-2">
                {[
                    ["ime", "Ime", "text"],
                    ["prezime", "Prezime", "text"],
                    ["email", "Email", "email"],
                    ["broj_indeksa", "Broj indeksa", "text"],
                ].map(([kljuc, natpis, tip]) => (
                    <label key={kljuc} className="flex min-w-0 flex-col gap-1.5 text-sitno font-bold">
                        {natpis} *
                        <input
                            type={tip}
                            value={identitet[kljuc]}
                            onChange={(e) => podesiIdentitet({ ...identitet, [kljuc]: e.target.value })}
                            className={`${KLASE_POLJA} text-telo font-normal`}
                        />
                    </label>
                ))}
            </div>

            <button type="button" onClick={posalji} disabled={salje} className={`${GLAVNO_DUGME} sm:self-start`}>
                {salje ? "Slanje..." : "Pošalji odgovor"}
            </button>
        </div>
    );
}
