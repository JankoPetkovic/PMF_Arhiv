import { useState } from "react";
import { Link } from "@inertiajs/react";
import Navbar from "../Komponente/Alati/Navbar";
import { broj, datumPrikaz } from "../PomocniAlati/format";
import { TEKST_DUGME } from "../PomocniAlati/klaseFormi";

const NAZIVI_PERIODA = { 7: '7 dana', 30: '30 dana', 90: '90 dana', 365: 'Godina' };
const NAZIVI_UREDJAJA = { racunar: 'Računar', mobilni: 'Telefon', tablet: 'Tablet' };

function Ploca({ naslov, children, className = '' }) {
    return (
        <section aria-label={naslov} className={`flex min-w-0 flex-col gap-3 rounded-ploca bg-staklo p-4 sm:p-5 ${className}`}>
            <h2 className="text-h3 font-extrabold">{naslov}</h2>
            {children}
        </section>
    );
}

function Brojka({ naziv, vrednost, opis }) {
    return (
        <div className="flex min-w-0 flex-col rounded-ploca bg-staklo p-4">
            <span className="text-sitno text-tekst-2">{naziv}</span>
            <b className="font-naslov text-h2 font-extrabold">{vrednost}</b>
            {opis && <span className="text-sitno text-tekst-2">{opis}</span>}
        </div>
    );
}

function promena(sada, pre) {
    if (!pre) return sada ? 'nema podataka za prethodni period' : null;
    const p = Math.round(((sada - pre) / pre) * 100);
    return `${p >= 0 ? '+' : '−'}${Math.abs(p)}% u odnosu na prethodni period`;
}

// Stubičasti grafikon poseta po danima: jedna serija, oznaka pri prelazu mišem, tabela kao zamena.
function GrafikonPoseta({ poDanima }) {
    const [aktivan, podesiAktivan] = useState(null);
    const najvise = Math.max(1, ...poDanima.map((d) => d.posete));
    const razmak = poDanima.length <= 90 ? 'gap-[2px]' : 'gap-0';
    const dan = aktivan !== null ? poDanima[aktivan] : null;
    const sredina = poDanima[Math.floor(poDanima.length / 2)];

    return (
        <div className="flex flex-col gap-2">
            <div className="relative h-56 pl-10" onMouseLeave={() => podesiAktivan(null)}>
                {/* Pomoćne linije: 0, pola i vrh. */}
                {[1, 0.5, 0].map((deo) => (
                    <div key={deo} className="pointer-events-none absolute inset-x-0 border-t border-linija" style={{ top: `${(1 - deo) * 100}%` }}>
                        <span className="absolute -top-2.5 left-0 w-9 text-right text-[11px] text-tekst-2">{broj(Math.round(najvise * deo))}</span>
                    </div>
                ))}
                <div role="img" aria-label={`Posete po danima, najviše ${broj(najvise)} u jednom danu. Tačni brojevi su u tabeli ispod.`} className={`relative flex h-full items-end ${razmak}`}>
                    {poDanima.map((d, i) => (
                        <div
                            key={d.datum}
                            onMouseEnter={() => podesiAktivan(i)}
                            className="flex h-full min-w-0 flex-1 items-end"
                        >
                            <div
                                className={`w-full rounded-t-[4px] ${aktivan === i ? 'bg-akcija-profil brightness-125' : 'bg-akcija-profil'}`}
                                style={{ height: d.posete ? `${Math.max(1.5, (d.posete / najvise) * 100)}%` : 0 }}
                            />
                        </div>
                    ))}
                </div>
                {dan && (
                    <div
                        className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-polje bg-[#14161a] px-3 py-2 text-sitno whitespace-nowrap text-white shadow-lg"
                        style={{ left: `calc(2.5rem + (100% - 2.5rem) * ${(aktivan + 0.5) / poDanima.length})` }}
                    >
                        <b>{datumPrikaz(dan.datum)}</b><br />
                        Posete: {broj(dan.posete)}<br />
                        Posetioci: {broj(dan.posetioci)}<br />
                        Preuzimanja: {broj(dan.preuzimanja)}
                    </div>
                )}
            </div>
            <div className="flex justify-between pl-10 text-[11px] text-tekst-2">
                <span>{datumPrikaz(poDanima[0].datum)}</span>
                {poDanima.length > 2 && <span>{datumPrikaz(sredina.datum)}</span>}
                <span>{datumPrikaz(poDanima[poDanima.length - 1].datum)}</span>
            </div>
            <details>
                <summary className={`${TEKST_DUGME} flex items-center`}>Prikaži kao tabelu</summary>
                <div className="max-h-72 overflow-auto">
                    <table className="w-full text-sitno">
                        <thead className="sticky top-0 bg-list text-left">
                            <tr><th className="py-1">Datum</th><th className="text-right">Posete</th><th className="text-right">Posetioci</th><th className="text-right">Preuzimanja</th></tr>
                        </thead>
                        <tbody>
                            {[...poDanima].reverse().map((d) => (
                                <tr key={d.datum} className="border-t border-linija">
                                    <td className="py-1">{datumPrikaz(d.datum)}</td>
                                    <td className="text-right">{broj(d.posete)}</td>
                                    <td className="text-right">{broj(d.posetioci)}</td>
                                    <td className="text-right">{broj(d.preuzimanja)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    );
}

// Spisak sa vodoravnom trakom: naziv levo, broj desno, traka ispod u jednoj boji.
function Rang({ stavke, prazno = 'Još nema podataka.' }) {
    if (!stavke.length) return <p className="text-tekst-2">{prazno}</p>;
    const najvise = Math.max(1, ...stavke.map((s) => s.broj));
    return (
        <ol className="flex flex-col gap-2">
            {stavke.map((s) => (
                <li key={s.kljuc} className="flex flex-col gap-1">
                    <div className="flex justify-between gap-3">
                        <span className="min-w-0 truncate" title={s.naziv}>
                            {s.href ? <Link href={s.href} className="underline">{s.naziv}</Link> : s.naziv}
                        </span>
                        <b className="shrink-0">{s.vrednost ?? broj(s.broj)}</b>
                    </div>
                    <div className="h-1.5 rounded-full bg-linija">
                        <div className="h-full rounded-full bg-akcija-profil" style={{ width: `${(s.broj / najvise) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ol>
    );
}

export default function Analitika({ dani, periodi, poDanima, ukupno, topStranice, topMaterijali, izvori, uredjaji, sadrzaj }) {
    const ukupnoUredjaja = Object.values(uredjaji).reduce((a, b) => a + b, 0);

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1440px] flex-col gap-3 px-3 pt-3 pb-10 text-tekst sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="flex flex-wrap items-end justify-between gap-3 rounded-pregrada bg-[#14161a] px-4 pt-2 pb-4 text-white sm:rounded-ploca sm:px-6">
                        <div>
                            <h1 className="text-h2 sm:text-h1">Analitika</h1>
                            <p className="text-sitno opacity-80">Vidljivo samo administratorima. Botovi i ova stranica se ne broje u posete.</p>
                        </div>
                        <nav aria-label="Period" className="flex flex-wrap gap-1">
                            {periodi.map((p) => (
                                <Link
                                    key={p}
                                    href={`/analitika?dani=${p}`}
                                    preserveScroll
                                    aria-current={p === dani ? 'page' : undefined}
                                    className={`flex min-h-11 items-center rounded-dugme px-4 font-bold ${p === dani ? 'bg-white text-[#14161a]' : 'border-2 border-white/60'}`}
                                >
                                    {NAZIVI_PERIODA[p]}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-5">
                        <Brojka naziv="Posete" vrednost={broj(ukupno.posete)} opis={promena(ukupno.posete, ukupno.prethodne_posete)} />
                        <Brojka naziv="Posetioci" vrednost={broj(ukupno.posetioci)} opis="zbir po danima" />
                        <Brojka naziv="Preuzimanja" vrednost={broj(ukupno.preuzimanja)} />
                        <Brojka naziv="Danas" vrednost={broj(ukupno.danas_posete)} opis={`${broj(ukupno.danas_posetioci)} posetilaca`} />
                        <Brojka naziv="Prijavljeni posetioci" vrednost={broj(ukupno.prijavljenih)} opis="različitih naloga" />
                    </div>

                    <Ploca naslov="Posete po danima">
                        <GrafikonPoseta poDanima={poDanima} />
                    </Ploca>

                    <div className="grid gap-3 sm:gap-5 lg:grid-cols-2">
                        <Ploca naslov="Najposećenije stranice">
                            <Rang stavke={topStranice.map((s) => ({ kljuc: s.putanja, naziv: s.naziv, broj: s.broj, href: s.putanja }))} />
                        </Ploca>
                        <Ploca naslov="Materijali">
                            <p className="-mt-2 text-sitno text-tekst-2">Po preuzimanjima; u zagradi su pregledi stranice.</p>
                            <Rang
                                prazno="Još nema preuzimanja ni pregleda."
                                stavke={topMaterijali.map((m) => ({
                                    kljuc: m.materijal_id,
                                    naziv: m.predmet ? `${m.naziv} · ${m.predmet}` : m.naziv,
                                    broj: m.preuzimanja,
                                    vrednost: `${broj(m.preuzimanja)} (${broj(m.pregledi)})`,
                                    href: `/materijal/${m.materijal_id}`,
                                }))}
                            />
                        </Ploca>
                        <Ploca naslov="Odakle dolaze">
                            <Rang prazno="Svi su došli direktno ili pretragom bez oznake izvora." stavke={izvori.map((i) => ({ kljuc: i.izvor, naziv: i.izvor, broj: i.broj }))} />
                        </Ploca>
                        <Ploca naslov="Uređaji">
                            <Rang stavke={Object.entries(uredjaji).sort((a, b) => b[1] - a[1]).map(([u, b]) => ({
                                kljuc: u,
                                naziv: NAZIVI_UREDJAJA[u] ?? u,
                                broj: b,
                                vrednost: `${broj(b)} · ${Math.round((b / ukupnoUredjaja) * 100)}%`,
                            }))} />
                        </Ploca>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                        <Brojka naziv="Materijala" vrednost={broj(sadrzaj.materijala)} opis={`+${broj(sadrzaj.novih_materijala)} u periodu`} />
                        <Brojka naziv="Korisnika" vrednost={broj(sadrzaj.korisnika)} opis={`${broj(sadrzaj.verifikovanih)} verifikovanih · +${broj(sadrzaj.registracija)} u periodu`} />
                        <Brojka naziv="Prijave na nalog" vrednost={broj(sadrzaj.prijava)} opis="u periodu" />
                        <Brojka naziv="Komentari i ocene" vrednost={`${broj(sadrzaj.komentara)} / ${broj(sadrzaj.ocena)}`} opis="u periodu" />
                    </div>

                </main>
            </div>
        </div>
    );
}
