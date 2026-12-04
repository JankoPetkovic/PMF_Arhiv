import { FaPlus, FaTrash } from "react-icons/fa";
import { KLASE_POLJA, IVICNO_DUGME, TEKST_DUGME } from "../../PomocniAlati/klaseFormi";

export const PRAZNO_PITANJE = () => ({ tekst: "", tip: "jednostruki", obavezno: true, dozvoli_drugo: false, opcije: ["", ""] });

export const PRAZNA_ANKETA = () => ({ imaAnketu: false, naslov: "", rok_trajanja: "", dozvoli_vise: false, pitanja: [PRAZNO_PITANJE()] });

// Pretvori postojeću anketu (iz objava.anketa) u stanje graditelja.
export function anketaUStanje(anketa) {
    if (!anketa) return PRAZNA_ANKETA();
    return {
        imaAnketu: true,
        naslov: anketa.naslov ?? "",
        rok_trajanja: anketa.rok_trajanja ? anketa.rok_trajanja.slice(0, 16) : "", // za datetime-local
        dozvoli_vise: !!anketa.dozvoli_vise,
        pitanja: (anketa.pitanja ?? []).map((p) => ({
            tekst: p.tekst,
            tip: p.tip,
            obavezno: p.obavezno,
            dozvoli_drugo: p.dozvoli_drugo,
            opcije: (p.opcije ?? []).map((o) => o.tekst),
        })),
    };
}

export default function AnketaGraditelj({ stanje, podesiStanje }) {
    const azuriraj = (izmene) => podesiStanje({ ...stanje, ...izmene });

    const azurirajPitanje = (i, izmene) => {
        const pitanja = stanje.pitanja.map((p, idx) => (idx === i ? { ...p, ...izmene } : p));
        azuriraj({ pitanja });
    };

    const dodajPitanje = () => azuriraj({ pitanja: [...stanje.pitanja, PRAZNO_PITANJE()] });
    const ukloniPitanje = (i) => azuriraj({ pitanja: stanje.pitanja.filter((_, idx) => idx !== i) });

    const dodajOpciju = (i) => azurirajPitanje(i, { opcije: [...stanje.pitanja[i].opcije, ""] });
    const azurirajOpciju = (i, j, vr) =>
        azurirajPitanje(i, { opcije: stanje.pitanja[i].opcije.map((o, idx) => (idx === j ? vr : o)) });
    const ukloniOpciju = (i, j) =>
        azurirajPitanje(i, { opcije: stanje.pitanja[i].opcije.filter((_, idx) => idx !== j) });

    const kvacica = "h-5 w-5 shrink-0 cursor-pointer accent-parlament";
    const redKvacice = "flex min-h-11 cursor-pointer items-center gap-2";
    const dugmeBrisanja = "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-greska";

    return (
        <div className="rounded-pregrada border border-linija bg-glava p-3">
            <label className={`${redKvacice} font-bold`}>
                <input
                    type="checkbox"
                    checked={stanje.imaAnketu}
                    onChange={(e) => azuriraj({ imaAnketu: e.target.checked })}
                    className={kvacica}
                />
                Dodaj anketu (poll) uz objavu
            </label>

            {stanje.imaAnketu && (
                <div className="mt-3 flex flex-col gap-3">
                    <input
                        type="text"
                        aria-label="Naslov ankete"
                        value={stanje.naslov}
                        onChange={(e) => azuriraj({ naslov: e.target.value })}
                        placeholder="Naslov ankete (opciono)"
                        className={KLASE_POLJA}
                    />
                    <label className="flex flex-col gap-1.5 text-sitno font-bold">
                        Rok trajanja
                        <input
                            type="datetime-local"
                            value={stanje.rok_trajanja}
                            onChange={(e) => azuriraj({ rok_trajanja: e.target.value })}
                            className={`${KLASE_POLJA} text-telo font-normal`}
                        />
                    </label>

                    <label className={redKvacice}>
                        <input
                            type="checkbox"
                            checked={stanje.dozvoli_vise}
                            onChange={(e) => azuriraj({ dozvoli_vise: e.target.checked })}
                            className={kvacica}
                        />
                        Dozvoli da isti korisnik popuni više puta
                    </label>

                    {stanje.pitanja.map((p, i) => (
                        <div key={i} className="flex flex-col gap-2 rounded-pregrada border border-linija bg-list p-3">
                            <div className="flex items-center justify-between gap-2">
                                <b className="font-naslov text-h3">Pitanje {i + 1}</b>
                                {stanje.pitanja.length > 1 && (
                                    <button type="button" aria-label={`Ukloni pitanje ${i + 1}`} title="Ukloni pitanje" onClick={() => ukloniPitanje(i)} className={dugmeBrisanja}>
                                        <FaTrash size={14} aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                aria-label={`Tekst pitanja ${i + 1}`}
                                value={p.tekst}
                                onChange={(e) => azurirajPitanje(i, { tekst: e.target.value })}
                                placeholder="Tekst pitanja"
                                className={`${KLASE_POLJA} font-bold`}
                            />
                            <select
                                aria-label="Vrsta odgovora"
                                value={p.tip}
                                onChange={(e) => azurirajPitanje(i, { tip: e.target.value })}
                                className={`${KLASE_POLJA} cursor-pointer`}
                            >
                                <option value="jednostruki">Jedan izbor</option>
                                <option value="visestruki">Više izbora</option>
                                <option value="slobodan">Slobodan unos</option>
                            </select>

                            <div className="flex flex-wrap items-center gap-x-5 text-sitno">
                                <label className={redKvacice}>
                                    <input type="checkbox" checked={p.obavezno} onChange={(e) => azurirajPitanje(i, { obavezno: e.target.checked })} className={kvacica} />
                                    Obavezno
                                </label>
                                {p.tip !== "slobodan" && (
                                    <label className={redKvacice}>
                                        <input type="checkbox" checked={p.dozvoli_drugo} onChange={(e) => azurirajPitanje(i, { dozvoli_drugo: e.target.checked })} className={kvacica} />
                                        Dozvoli „Drugo"
                                    </label>
                                )}
                            </div>

                            {p.tip !== "slobodan" && (
                                <div className="flex flex-col gap-2">
                                    {p.opcije.map((o, j) => (
                                        <div key={j} className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                aria-label={`Opcija ${j + 1}`}
                                                value={o}
                                                onChange={(e) => azurirajOpciju(i, j, e.target.value)}
                                                placeholder={`Opcija ${j + 1}`}
                                                className={`${KLASE_POLJA} min-w-0`}
                                            />
                                            {p.opcije.length > 1 && (
                                                <button type="button" aria-label={`Ukloni opciju ${j + 1}`} title="Ukloni opciju" onClick={() => ukloniOpciju(i, j)} className={dugmeBrisanja}>
                                                    <FaTrash size={12} aria-hidden="true" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                    <button type="button" onClick={() => dodajOpciju(i)} className={`${TEKST_DUGME} self-start`}>
                                        Dodaj opciju
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}

                    <button type="button" onClick={dodajPitanje} className={`${IVICNO_DUGME} border-dashed bg-list`}>
                        <FaPlus size={11} aria-hidden="true" /> Dodaj pitanje
                    </button>
                </div>
            )}
        </div>
    );
}
