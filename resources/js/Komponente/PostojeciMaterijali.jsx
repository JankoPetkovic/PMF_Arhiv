import { useEffect, useState } from "react";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";

const PRIKAZANO = 5;

// 1 materijal, 2 materijala, 5 materijala, 21 materijal
const naslov = (n) => {
    const jedan = n % 10 === 1 && n % 100 !== 11;
    const nekoliko = [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100);
    return `Ovde već ${nekoliko ? 'postoje' : 'postoji'} ${n} ${jedan ? 'materijal' : 'materijala'}`;
};

// Spisak linkova ka materijalima; otvaraju se u novoj kartici da se započeta forma ne izgubi.
export function SpisakMaterijala({ materijali, opis }) {
    return (
        <ul className="flex flex-col">
            {materijali.map((m) => (
                <li key={m.materijal_id} className="[overflow-wrap:anywhere]">
                    <a
                        href={`/materijal/${m.materijal_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block py-2 font-bold text-veza underline"
                    >
                        {m.naziv}
                    </a>
                    <span className="text-sitno text-tekst-2"> · {opis(m)}</span>
                </li>
            ))}
        </ul>
    );
}

/**
 * Šta već stoji u arhivi za izabrani predmet, akademsku godinu i (ako je izabran) tip ili podtip.
 * Server sam odbija isti fajl; ovo je za isti blanket slikan drugi put, što samo čovek prepoznaje.
 */
export default function PostojeciMaterijali({ predmetId, skolskaGodina, tipId, podtipId }) {
    const [nadjeno, podesiNadjeno] = useState(null);

    useEffect(() => {
        podesiNadjeno(null);
        if (!predmetId || !skolskaGodina) return;
        let aktuelno = true;
        ServisMaterijala.vratiPostojece({
            predmet_id: predmetId,
            skolska_godina: skolskaGodina,
            ...(podtipId ? { podtip_materijala_id: podtipId } : tipId ? { tip_materijala_id: tipId } : {}),
            poStranici: PRIKAZANO,
        })
            .then((rezultat) => aktuelno && podesiNadjeno(rezultat))
            .catch(() => {}); // Samo pomoć pri izboru; slanje radi i bez spiska.
        return () => { aktuelno = false; };
    }, [predmetId, skolskaGodina, tipId, podtipId]);

    const ukupno = nadjeno?.total ?? 0;

    return (
        <div role="status">
            {ukupno > 0 && (
                <div className="rounded-pregrada border-2 border-tekst bg-list p-3">
                    <p className="font-bold">{naslov(ukupno)}</p>
                    <p className="text-sitno text-tekst-2">Proveri da isti materijal nije već među njima.</p>
                    <SpisakMaterijala
                        materijali={nadjeno.data}
                        opis={(m) => [m.podtip, m.skolska_godina].filter(Boolean).join(', ')}
                    />
                    {ukupno > nadjeno.data.length && (
                        <p className="text-sitno text-tekst-2">Prikazano je {nadjeno.data.length} najnovijih.</p>
                    )}
                </div>
            )}
        </div>
    );
}
