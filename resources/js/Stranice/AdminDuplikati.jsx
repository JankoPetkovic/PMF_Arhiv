import { useState } from "react";
import { router, usePage } from "@inertiajs/react";
import axios from "axios";
import Navbar from "../Komponente/Alati/Navbar";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { razlogGreske } from "../PomocniAlati/slanjeMaterijala";
import { datumPrikaz } from "../PomocniAlati/format";
import { GLAVNO_DUGME, IVICNO_DUGME, SPOREDNO_DUGME } from "../PomocniAlati/klaseFormi";

const velicina = (b) => (b < 1024 * 1024 ? `${Math.ceil(b / 1024)} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`);

function Kopija({ kopija, brise, poslednja, podesi }) {
    const izbor = (vrednost, natpis, klasaIzabranog) => (
        <button
            type="button"
            aria-pressed={brise === vrednost}
            aria-label={`${natpis}: ${kopija.naziv}, ${kopija.predmet}`}
            disabled={vrednost && poslednja}
            onClick={() => podesi(vrednost)}
            className={`min-h-11 flex-1 cursor-pointer rounded-dugme border-2 px-4 text-sitno font-bold disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none ${
                brise === vrednost ? klasaIzabranog : 'border-linija-polja'
            }`}
        >
            {natpis}
        </button>
    );

    return (
        <li className="flex flex-col gap-2 border-t border-linija py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0 [overflow-wrap:anywhere]">
                <a
                    href={`/materijal/${kopija.materijal_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-block py-1 font-bold text-veza ${brise ? 'line-through' : 'underline'}`}
                >
                    {kopija.naziv}
                </a>
                <p>{kopija.smer} · <b>{kopija.predmet}</b> · {kopija.podtip} · {kopija.skolska_godina}</p>
                <p className="text-sitno text-tekst-2">
                    Dodato {datumPrikaz(kopija.dodato)} · {kopija.autor ?? 'Obrisan nalog'} · komentara: {kopija.komentara} · ocena: {kopija.ocena}
                </p>
            </div>
            <div role="group" aria-label="Šta sa ovom kopijom" className="flex shrink-0 gap-2">
                {izbor(false, 'Ostaje', 'border-uspeh text-uspeh')}
                {izbor(true, 'Briši', 'border-greska text-greska')}
            </div>
        </li>
    );
}

function Grupa({ grupa, zaBrisanje, podesi }) {
    const ostaje = grupa.materijali.filter((m) => !zaBrisanje.has(m.materijal_id));

    return (
        <li className="rounded-ploca bg-list p-4 sm:p-5">
            <p className="pb-2 text-sitno text-tekst-2">
                Kopija: {grupa.materijali.length} · {velicina(grupa.velicina)}
                {ostaje.length === 1 && ' · bar jedna mora da ostane'}
            </p>
            <ul>
                {grupa.materijali.map((m) => (
                    <Kopija
                        key={m.materijal_id}
                        kopija={m}
                        brise={zaBrisanje.has(m.materijal_id)}
                        poslednja={ostaje.length === 1 && ostaje[0] === m}
                        podesi={(brise) => podesi([m.materijal_id], brise)}
                    />
                ))}
            </ul>
        </li>
    );
}

function Odeljak({ naslov, opis, grupe, ...ostalo }) {
    if (grupe.length === 0) return null;
    return (
        <section className="flex flex-col gap-3">
            <div className="rounded-ploca bg-list px-4 py-3 sm:px-5">
                <h2 className="text-h2">{naslov} ({grupe.length})</h2>
                <p className="text-sitno text-tekst-2">{opis}</p>
            </div>
            <ul className="flex flex-col gap-3">
                {grupe.map((g) => <Grupa key={g.otisak} grupa={g} {...ostalo} />)}
            </ul>
        </section>
    );
}

export default function AdminDuplikati() {
    const { grupe, neuporedjenih } = usePage().props;
    const [zaBrisanje, podesiZaBrisanje] = useState(new Set());
    const [potvrda, podesiPotvrdu] = useState(false);
    const [radi, podesiRadi] = useState(false);

    const podesi = (idjevi, brise) => {
        podesiPotvrdu(false);
        podesiZaBrisanje((prethodni) => {
            const novi = new Set(prethodni);
            idjevi.forEach((id) => (brise ? novi.add(id) : novi.delete(id)));
            return novi;
        });
    };

    const visak = grupe.flatMap((g) => g.materijali.filter((m) => m.visak).map((m) => m.materijal_id));

    // Predlog zamenjuje dosadašnji izbor, da nijedna grupa ne ostane bez kopije.
    const oznaciVisak = () => {
        podesiPotvrdu(false);
        podesiZaBrisanje(new Set(visak));
    };

    const obrisi = async () => {
        podesiRadi(true);
        try {
            const { data } = await axios.post('/admin/duplikati/obrisi', { materijali: [...zaBrisanje] });
            // Grupe i predlog se računaju na serveru, pa se posle brisanja uzimaju iznova.
            await new Promise((gotovo) => router.reload({ only: ['grupe', 'neuporedjenih'], onFinish: gotovo }));
            podesiZaBrisanje(new Set());
            prikaziToastNotifikaciju(`Obrisano kopija: ${data.obrisani.length}`, TipToastNotifikacije.Uspesno);
        } catch (greska) {
            prikaziToastNotifikaciju(razlogGreske(greska), TipToastNotifikacije.Greska);
        } finally {
            podesiRadi(false);
            podesiPotvrdu(false);
        }
    };

    const zajednicko = { zaBrisanje, podesi };

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1100px] flex-col gap-4 px-3 pt-4 pb-16 sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-ploca bg-akcija-objavi px-4 py-3 text-white sm:px-6 sm:py-4">
                        <h1 className="text-h1">Duplikati</h1>
                        <p className="text-sitno">Isti fajlovi objavljeni više puta. Izaberi koja kopija ostaje, a koja se briše.</p>
                    </div>

                    {neuporedjenih > 0 && (
                        <p className="rounded-ploca bg-list p-4 text-sitno">
                            Nije upoređeno materijala: <b>{neuporedjenih}</b>. Pokreni <code>php artisan materijali:otisci</code> na serveru.
                            Ako broj ostane isti, tim materijalima nedostaje fajl na serveru.
                        </p>
                    )}

                    {grupe.length === 0 && <p className="rounded-ploca bg-list p-4 font-bold sm:p-6">Nema duplikata.</p>}

                    {visak.length > 0 && (
                        <div className="flex flex-col gap-2 rounded-ploca bg-list p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
                            <p className="text-sitno">Predlog ostavlja na svakom predmetu kopiju sa najviše komentara i ocena, a među jednakima najstariju.</p>
                            <button type="button" disabled={radi} onClick={oznaciVisak} className={`${IVICNO_DUGME} shrink-0`}>
                                Označi višak ({visak.length})
                            </button>
                        </div>
                    )}

                    <Odeljak
                        naslov="Na istom predmetu"
                        opis="Isti fajl stoji više puta na istom predmetu."
                        grupe={grupe.filter((g) => g.isti_predmet)}
                        {...zajednicko}
                    />
                    <Odeljak
                        naslov="Na različitim predmetima"
                        opis="Možda je namerno, npr. kad je predmet isti na dva smera."
                        grupe={grupe.filter((g) => !g.isti_predmet)}
                        {...zajednicko}
                    />

                    {zaBrisanje.size > 0 && (
                        <div className="sticky bottom-3 z-20 flex flex-col gap-2 rounded-ploca border-2 border-greska bg-list p-3 sm:p-4">
                            {potvrda ? (
                                <div role="alertdialog" aria-label="Potvrda brisanja" className="flex flex-col gap-2">
                                    <p className="font-bold">
                                        Obrisati kopija: {zaBrisanje.size}? Nestaju sa sajta zajedno sa svojim komentarima i ocenama, a linkovi ka njima prestaju da rade.
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" disabled={radi} aria-busy={radi} onClick={obrisi} className={GLAVNO_DUGME}>
                                            {radi ? 'Brišem…' : 'Obriši'}
                                        </button>
                                        <button type="button" disabled={radi} onClick={() => podesiPotvrdu(false)} className={SPOREDNO_DUGME}>Otkaži</button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={() => podesiPotvrdu(true)} className={GLAVNO_DUGME}>
                                        Obriši označene ({zaBrisanje.size})
                                    </button>
                                    <button type="button" onClick={() => podesiZaBrisanje(new Set())} className={SPOREDNO_DUGME}>Poništi izbor</button>
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
