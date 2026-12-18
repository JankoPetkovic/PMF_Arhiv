import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import Navbar from "../Komponente/Alati/Navbar";
import { KLASE_POLJA, GLAVNO_DUGME, SPOREDNO_DUGME, TEKST_DUGME, IVICNO_DUGME } from "../PomocniAlati/klaseFormi";
import { datumPrikaz, opsegDatuma } from "../PomocniAlati/format";

const GRUPE = ['prva_oas', 'prva_mas', 'starije'];
const KRATKO = { prva_oas: 'OAS 1. godina', prva_mas: 'MAS i DAS 1. godina', starije: 'Starije godine' };

// "2026-12-17" -> "2027-12-17" (29. februar postaje 28.)
const godinuKasnije = (datum) => {
    if (!datum) return '';
    const [g, m, d] = datum.split('-');
    return `${Number(g) + 1}-${m}-${m === '02' && d === '29' ? '28' : d}`;
};

const prazanRok = (naziv = '', idir = '') => ({
    naziv, idir,
    prijava: ['', ''],
    trajanje: Object.fromEntries(GRUPE.map((g) => [g, ['', '']])),
});

// Rokovi iz baze u oblik forme: svaka grupa ima par datuma (prazan kad grupa nema rok).
const uFormu = (rokovi) => rokovi.map((r) => ({
    naziv: r.naziv,
    idir: r.idir,
    prijava: [...r.prijava],
    trajanje: Object.fromEntries(GRUPE.map((g) => [g, r.trajanje[g] ? [...r.trajanje[g]] : ['', '']])),
}));

// Predlog za novu školsku godinu: prošlogodišnji rokovi pomereni za godinu, ili prazan šablon.
function predlogZaNovu(kalendari, sablon) {
    const poslednji = kalendari[0];
    if (!poslednji) {
        return { skolska_godina: new Date().getFullYear(), rokovi: sablon.map((s) => prazanRok(s.naziv, s.idir)), predlog: false };
    }
    const rokovi = uFormu(poslednji.rokovi).map((r) => ({
        ...r,
        prijava: r.prijava.map(godinuKasnije),
        trajanje: Object.fromEntries(GRUPE.map((g) => [g, r.trajanje[g].map(godinuKasnije)])),
    }));
    return { skolska_godina: poslednji.skolska_godina + 1, rokovi, predlog: true };
}

function Period({ legenda, vrednost, promeni }) {
    return (
        <fieldset className="flex min-w-0 flex-col gap-1">
            <legend className="mb-1 text-sitno font-bold">{legenda}</legend>
            <div className="flex items-center gap-1.5">
                <input type="date" aria-label={`${legenda}, od`} value={vrednost[0]} onChange={(e) => promeni([e.target.value, vrednost[1]])} className={`${KLASE_POLJA} min-w-0`} />
                <span aria-hidden="true">–</span>
                <input type="date" aria-label={`${legenda}, do`} value={vrednost[1]} min={vrednost[0] || undefined} onChange={(e) => promeni([vrednost[0], e.target.value])} className={`${KLASE_POLJA} min-w-0`} />
            </div>
        </fieldset>
    );
}

function FormaKalendara({ pocetno, izmena, grupe, otkazi }) {
    const forma = useForm({ skolska_godina: pocetno.skolska_godina, pdf: null, rokovi: pocetno.rokovi });
    const rokovi = forma.data.rokovi;

    const promeniRok = (i, izmeni) => forma.setData('rokovi', rokovi.map((r, j) => (j === i ? izmeni(r) : r)));

    const sacuvaj = (e) => {
        e.preventDefault();
        forma.transform((d) => ({ ...d, rokovi: JSON.stringify(d.rokovi) }));
        forma.post('/admin/kalendar', { forceFormData: true, preserveScroll: true, onSuccess: otkazi });
    };

    const Greska = ({ polje }) => forma.errors[polje]
        ? <p role="alert" className="rounded-polje border-2 border-greska p-3 text-sitno font-bold text-greska">{forma.errors[polje]}</p>
        : null;

    return (
        <form onSubmit={sacuvaj} className="flex flex-col gap-4 rounded-ploca bg-list p-4 sm:p-6">
            <h2 className="text-h2">{izmena ? `Izmena kalendara ${pocetno.skolska_godina}/${String(pocetno.skolska_godina + 1).slice(-2)}` : 'Novi akademski kalendar'}</h2>
            {pocetno.predlog && (
                <p className="rounded-polje border border-linija-polja p-3 text-sitno">
                    Datumi su <b>predlog</b>: prošlogodišnji rokovi pomereni za godinu dana. Uporedite svaki datum sa novim PDF-om, jer se dani u nedelji menjaju.
                </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                    <span className="text-sitno font-bold">Školska godina (početna)</span>
                    <input type="number" min="2020" max="2100" required disabled={izmena} value={forma.data.skolska_godina} onChange={(e) => forma.setData('skolska_godina', Number(e.target.value))} className={KLASE_POLJA} />
                    <span className="text-sitno text-tekst-2">{forma.data.skolska_godina}/{String(Number(forma.data.skolska_godina) + 1).slice(-2)}</span>
                </label>
                <label className="flex flex-col gap-1">
                    <span className="text-sitno font-bold">PDF kalendara {izmena && <span className="font-normal text-tekst-2">(prazno = zadrži postojeći)</span>}</span>
                    <input type="file" accept="application/pdf,.pdf" onChange={(e) => forma.setData('pdf', e.target.files[0] ?? null)} className={`${KLASE_POLJA} py-2`} />
                    <span className="text-sitno text-tekst-2">PDF je na sajtu fakulteta, odeljak „Akademski kalendar”. Studenti ga otvaraju sa kartice roka na početnoj.</span>
                </label>
            </div>
            <Greska polje="skolska_godina"/>
            <Greska polje="pdf"/>

            <div className="flex flex-col gap-1 text-sitno text-tekst-2">
                <p>Za svaki rok unesite prijavu i trajanje po grupama, kako piše u kalendaru (ljubičaste nedelje). Grupu koja nema rok ostavite praznu: npr. prva godina nema decembarski rok.</p>
                <ul className="list-disc pl-5">
                    {GRUPE.map((g) => <li key={g}><b>{KRATKO[g]}</b>: {grupe[g]}</li>)}
                </ul>
            </div>

            <ol className="flex flex-col gap-3">
                {rokovi.map((rok, i) => (
                    <li key={i} className="flex flex-col gap-3 rounded-pregrada border border-linija p-3 sm:p-4">
                        <div className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
                            <label className="flex flex-col gap-1">
                                <span className="text-sitno font-bold">Naziv roka</span>
                                <input type="text" required maxLength={60} value={rok.naziv} onChange={(e) => promeniRok(i, (r) => ({ ...r, naziv: e.target.value }))} className={KLASE_POLJA} />
                            </label>
                            <label className="flex flex-col gap-1">
                                <span className="text-sitno font-bold" title="Parametar idir u adresi rasporeda ispita na sajtu PMF-a">Broj na sajtu (idir)</span>
                                <input type="number" required min="1" max="99" value={rok.idir} onChange={(e) => promeniRok(i, (r) => ({ ...r, idir: e.target.value }))} className={KLASE_POLJA} />
                            </label>
                            <button type="button" onClick={() => forma.setData('rokovi', rokovi.filter((_, j) => j !== i))} className={TEKST_DUGME}>
                                Ukloni rok
                            </button>
                        </div>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <Period legenda="Prijava ispita" vrednost={rok.prijava} promeni={(p) => promeniRok(i, (r) => ({ ...r, prijava: p }))}/>
                            {GRUPE.map((g) => (
                                <Period key={g} legenda={`Rok: ${KRATKO[g]}`} vrednost={rok.trajanje[g]} promeni={(p) => promeniRok(i, (r) => ({ ...r, trajanje: { ...r.trajanje, [g]: p } }))}/>
                            ))}
                        </div>
                    </li>
                ))}
            </ol>
            <button type="button" onClick={() => forma.setData('rokovi', [...rokovi, prazanRok()])} className={`${IVICNO_DUGME} self-start`}>
                Dodaj rok
            </button>

            <Greska polje="rokovi"/>
            <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={forma.processing} className={GLAVNO_DUGME}>
                    {forma.processing ? 'Čuvanje…' : 'Sačuvaj kalendar'}
                </button>
                <button type="button" onClick={otkazi} className={SPOREDNO_DUGME}>Otkaži</button>
            </div>
        </form>
    );
}

// /admin/kalendar: PDF akademskog kalendara i datumi ispitnih rokova. Termine ispita sajt preuzima sam.
export default function AdminKalendar({ kalendari, sablon, grupe, istice }) {
    const { flash } = usePage().props;
    // null = forma zatvorena; inače početni podaci forme i da li je izmena postojećeg kalendara
    const [forma, podesiFormu] = useState(istice ? { pocetno: predlogZaNovu(kalendari, sablon), izmena: false } : null);

    const otvoriNovi = () => podesiFormu({ pocetno: predlogZaNovu(kalendari, sablon), izmena: false });
    const otvoriIzmenu = (k) => podesiFormu({ pocetno: { skolska_godina: k.skolska_godina, rokovi: uFormu(k.rokovi), predlog: false }, izmena: true });
    const obrisi = (k) => {
        if (!window.confirm(`Obrisati kalendar ${k.naziv} i njegov PDF? Rokovi te školske godine više se neće prikazivati.`)) return;
        router.delete(`/admin/kalendar/${k.skolska_godina}`, { preserveScroll: true });
    };

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1100px] flex-col gap-4 px-3 pt-4 pb-16 text-tekst sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-ploca bg-akcija-analitika px-4 py-3 text-white sm:px-6 sm:py-4">
                        <h1 className="text-h1">Akademski kalendar</h1>
                        <p className="text-sitno">Ispitni rokovi: prijava i trajanje. Termine ispita sajt preuzima sam sa sajta PMF-a, na svakih 6 sati.</p>
                    </div>

                    {flash?.success && <p role="status" className="rounded-ploca border-2 border-uspeh bg-list p-4 font-bold text-uspeh">{flash.success}</p>}

                    {istice && (
                        <p role="alert" className="rounded-ploca border-2 border-brend bg-list p-4">
                            <b>Kalendar ističe.</b> Poslednji upisani rok traje do {datumPrikaz(istice)}. Unesite kalendar za sledeću školsku godinu čim ga fakultet objavi; do tada adminima stiže podsetnik mejlom.
                        </p>
                    )}

                    <section aria-labelledby="upisani" className="flex flex-col gap-3 rounded-ploca bg-list p-4 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 id="upisani" className="text-h2">Upisani kalendari</h2>
                            {!forma && <button type="button" onClick={otvoriNovi} className={GLAVNO_DUGME}>Novi kalendar</button>}
                        </div>
                        {kalendari.length === 0 ? (
                            <p>Nema upisanih kalendara, pa sajt ne prikazuje ispitne rokove.</p>
                        ) : (
                            <ul className="flex flex-col">
                                {kalendari.map((k) => {
                                    const kraj = k.rokovi.flatMap((r) => Object.values(r.trajanje).map((t) => t[1])).sort().at(-1);
                                    return (
                                        <li key={k.skolska_godina} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-linija py-3 first:border-t-0">
                                            <div className="min-w-0 flex-1 basis-60">
                                                <b className="block text-h3 font-naslov">{k.naziv}</b>
                                                <span className="block text-sitno text-tekst-2">
                                                    {k.rokovi.length} rokova · {opsegDatuma(k.rokovi[0].prijava[0], kraj)}
                                                    {k.azurirano && ` · ažurirano ${datumPrikaz(k.azurirano)}`}
                                                </span>
                                                {k.pdf
                                                    ? <a href={k.pdf} target="_blank" rel="noopener noreferrer" className="text-sitno font-bold underline">PDF kalendara</a>
                                                    : <span className="text-sitno text-tekst-2">PDF nije postavljen</span>}
                                            </div>
                                            <div className="flex gap-2">
                                                <button type="button" onClick={() => otvoriIzmenu(k)} className={IVICNO_DUGME}>Izmeni</button>
                                                <button type="button" onClick={() => obrisi(k)} className={IVICNO_DUGME}>Obriši</button>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    {forma && (
                        <FormaKalendara
                            key={`${forma.izmena}-${forma.pocetno.skolska_godina}`}
                            pocetno={forma.pocetno}
                            izmena={forma.izmena}
                            grupe={grupe}
                            otkazi={() => podesiFormu(null)}
                        />
                    )}
                </main>
            </div>
        </div>
    );
}
