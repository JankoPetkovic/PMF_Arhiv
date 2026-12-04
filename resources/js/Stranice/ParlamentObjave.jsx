import { useId, useState } from "react";
import { usePage, router } from "@inertiajs/react";
import Navbar from "../Komponente/Alati/Navbar";
import Dialog from "../Komponente/Dialog";
import ServisParlamenta from "../PomocniAlati/Servisi/ServisParlamenta";
import ServisAnkete from "../PomocniAlati/Servisi/ServisAnkete";
import AnketaGraditelj, { PRAZNA_ANKETA, anketaUStanje } from "../Komponente/Parlament/AnketaGraditelj";
import AnketaForma from "../Komponente/Parlament/AnketaForma";
import RezimeAnkete from "../Komponente/Parlament/RezimeAnkete";
import EditorTeksta from "../Komponente/Parlament/EditorTeksta";
import { formatirajSadrzaj } from "../PomocniAlati/formatirajTekst";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { FaPlus, FaExternalLinkAlt, FaRegUserCircle, FaPoll, FaDownload } from "react-icons/fa";
import { KLASE_POLJA, GLAVNO_DUGME, IVICNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";

function gradiAnketuPayload(stanje) {
    return {
        naslov: stanje.naslov || null,
        rok_trajanja: stanje.rok_trajanja || null,
        dozvoli_vise: !!stanje.dozvoli_vise,
        pitanja: stanje.pitanja
            .filter((p) => p.tekst.trim())
            .map((p) => ({
                tekst: p.tekst.trim(),
                tip: p.tip,
                obavezno: p.obavezno,
                dozvoli_drugo: p.tip !== "slobodan" ? p.dozvoli_drugo : false,
                opcije: p.tip === "slobodan" ? [] : p.opcije.filter((o) => o.trim()).map((o) => ({ tekst: o.trim() })),
            })),
    };
}

const KARTICA = 'rounded-t-kartica rounded-b-pregrada border-t-8 border-parlament bg-list shadow-kartica';

export default function ParlamentObjave() {
    const { objave = [], mozeUpravljati = false, paginacija = { trenutna: 1, ukupno: 1 } } = usePage().props;

    const idiNaStranicu = (s) => router.get('/parlament', { stranica: s }, { preserveScroll: true, preserveState: false });

    const [dialogForme, podesiDialogForme] = useState(false);
    const [objavaZaIzmenu, podesiObjavuZaIzmenu] = useState(null);
    const [dialogBrisanja, podesiDialogBrisanja] = useState(null);
    const [brise, podesiBrise] = useState(false);

    const otvoriKreiranje = () => {
        podesiObjavuZaIzmenu(null);
        podesiDialogForme(true);
    };

    const otvoriIzmenu = (objava) => {
        podesiObjavuZaIzmenu(objava);
        podesiDialogForme(true);
    };

    const obradiBrisanje = async () => {
        if (!dialogBrisanja) return;
        podesiBrise(true);
        try {
            await ServisParlamenta.obrisi(dialogBrisanja.parlament_objava_id);
            podesiDialogBrisanja(null);
            router.reload();
        } finally {
            podesiBrise(false);
        }
    };

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>

            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[960px] flex-col gap-4 px-3 pt-4 pb-16 sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-ploca bg-parlament px-4 py-3 text-white sm:px-6 sm:py-4">
                        <h1 className="text-h1">Studentski parlament</h1>
                        <p className="mt-1 font-bold">Najnovije informacije studentskog parlamenta</p>
                    </div>

                    {mozeUpravljati && (
                        <div className="flex flex-col sm:flex-row sm:justify-end">
                            <button type="button" onClick={otvoriKreiranje} className={GLAVNO_DUGME}>
                                <FaPlus size={13} aria-hidden="true" /> Nova objava
                            </button>
                        </div>
                    )}

                    {objave.length === 0 ? (
                        <p className={`${KARTICA} p-5 font-bold`}>Još uvek nema objava.</p>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {objave.map((o) => (
                                <KarticaObjave
                                    key={o.parlament_objava_id}
                                    objava={o}
                                    mozeUpravljati={mozeUpravljati}
                                    onIzmeni={() => otvoriIzmenu(o)}
                                    onObrisi={() => podesiDialogBrisanja(o)}
                                />
                            ))}
                        </div>
                    )}

                    {paginacija.ukupno > 1 && (
                        <nav aria-label="Stranice" className="flex items-center justify-center gap-3 self-center rounded-dugme bg-staklo p-2">
                            <button
                                type="button"
                                aria-label="Prethodna stranica"
                                onClick={() => idiNaStranicu(paginacija.trenutna - 1)}
                                disabled={paginacija.trenutna <= 1}
                                className={IVICNO_DUGME}
                            >
                                ←
                            </button>
                            <span className="font-bold">{paginacija.trenutna} / {paginacija.ukupno}</span>
                            <button
                                type="button"
                                aria-label="Sledeća stranica"
                                onClick={() => idiNaStranicu(paginacija.trenutna + 1)}
                                disabled={paginacija.trenutna >= paginacija.ukupno}
                                className={IVICNO_DUGME}
                            >
                                →
                            </button>
                        </nav>
                    )}
                </main>
            </div>

            <Dialog
                naslov={objavaZaIzmenu ? "Izmena objave" : "Nova objava"}
                prikaziDialog={dialogForme}
                podesiPrikaziDialog={podesiDialogForme}
                sadrzaj={
                    <FormaObjave
                        objava={objavaZaIzmenu}
                        zatvori={() => podesiDialogForme(false)}
                    />
                }
            />

            <Dialog
                naslov={"Brisanje objave"}
                prikaziDialog={!!dialogBrisanja}
                podesiPrikaziDialog={() => podesiDialogBrisanja(null)}
                sadrzaj={
                    <div className="flex w-full flex-col gap-4 sm:w-80">
                        <p>Obrisati objavu <span className="font-bold break-words">{dialogBrisanja?.naslov}</span>?</p>
                        <button type="button" onClick={obradiBrisanje} disabled={brise} className={GLAVNO_DUGME}>
                            {brise ? 'Brisanje...' : 'Obriši'}
                        </button>
                    </div>
                }
            />
        </div>
    );
}

function KarticaObjave({ objava, mozeUpravljati, onIzmeni, onObrisi }) {
    return (
        <article className={`${KARTICA} overflow-hidden`}>
            {objava.slika && (
                <img src={objava.slika} alt={objava.naslov} className="max-h-80 w-full object-cover" />
            )}
            <div className="flex flex-col gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sitno text-tekst-2">
                    <FaRegUserCircle size={14} aria-hidden="true" />
                    <span>{objava.autor || 'Nepoznat autor'}</span>
                    {objava.datum_objave && <span>· {objava.datum_objave}</span>}
                </div>

                <h2 className="text-h2 break-words">{objava.naslov}</h2>

                {objava.sadrzaj && (
                    <p
                        className="max-w-[68ch] break-words"
                        dangerouslySetInnerHTML={{ __html: formatirajSadrzaj(objava.sadrzaj) }}
                    />
                )}

                {objava.link && (
                    <a
                        href={objava.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 self-start font-bold text-veza underline"
                    >
                        <FaExternalLinkAlt size={12} aria-hidden="true" /> Otvori link
                    </a>
                )}

                {objava.anketa && (
                    <div className="flex flex-col gap-2">
                        {mozeUpravljati && (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-sitno">
                                    <span className="inline-flex items-center gap-1.5 text-tekst-2">
                                        <FaPoll size={13} aria-hidden="true" /> Anketa · {objava.anketa.broj_odgovora} odgovora
                                    </span>
                                    <a
                                        href={`/anketa/${objava.anketa.anketa_id}/rezultati`}
                                        className="inline-flex min-h-11 items-center gap-1.5 font-bold text-uspeh underline"
                                    >
                                        <FaDownload size={12} aria-hidden="true" /> Preuzmi rezultate (CSV)
                                    </a>
                                </div>
                                <RezimeAnkete anketaId={objava.anketa.anketa_id} />
                            </>
                        )}
                        <AnketaForma anketa={objava.anketa} />
                    </div>
                )}

                {mozeUpravljati && (
                    <div className="flex flex-wrap gap-2.5 border-t border-linija pt-3">
                        <button type="button" onClick={onIzmeni} className={IVICNO_DUGME}>
                            Izmeni
                        </button>
                        <button type="button" onClick={onObrisi} className={`${IVICNO_DUGME} !border-greska text-greska`}>
                            Obriši
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}

function FormaObjave({ objava, zatvori }) {
    const [naslov, podesiNaslov] = useState(objava?.naslov ?? "");
    const [sadrzaj, podesiSadrzaj] = useState(objava?.sadrzaj ?? "");
    const [link, podesiLink] = useState(objava?.link ?? "");
    const [slika, podesiSliku] = useState(null);
    const [ukloniSliku, podesiUkloniSliku] = useState(false);
    const [anketaStanje, podesiAnketaStanje] = useState(() => objava?.anketa ? anketaUStanje(objava.anketa) : PRAZNA_ANKETA());
    const [cuva, podesiCuva] = useState(false);
    const id = useId();

    const imaPostojecuSliku = !!objava?.slika && !ukloniSliku && !slika;

    const obradiSlanje = async () => {
        if (!naslov.trim() || cuva) {
            if (!naslov.trim()) prikaziToastNotifikaciju("Naslov je obavezan", TipToastNotifikacije.Info);
            return;
        }
        podesiCuva(true);
        try {
            const fd = new FormData();
            fd.append("naslov", naslov.trim());
            fd.append("sadrzaj", sadrzaj ?? "");
            if (link.trim()) fd.append("link", link.trim());
            if (slika) fd.append("slika", slika);
            if (objava && ukloniSliku) fd.append("ukloni_sliku", "1");

            const rez = objava
                ? await ServisParlamenta.izmeni(objava.parlament_objava_id, fd)
                : await ServisParlamenta.kreiraj(fd);

            const objavaId = objava?.parlament_objava_id ?? rez?.objava?.parlament_objava_id;

            // Sačuvaj/obriši anketu (greška ankete ne sme da blokira zatvaranje).
            if (objavaId) {
                try {
                    if (anketaStanje.imaAnketu) {
                        const payload = gradiAnketuPayload(anketaStanje);
                        if (payload.pitanja.length > 0) {
                            await ServisAnkete.sacuvaj(objavaId, payload);
                        }
                    } else if (objava?.anketa) {
                        await ServisAnkete.obrisi(objavaId);
                    }
                } catch (_) {}
            }

            zatvori();
            router.reload();
        } catch (_) {
        } finally {
            podesiCuva(false);
        }
    };

    return (
        <div className="flex w-full flex-col gap-4 sm:w-[34rem] sm:max-w-[calc(95vw-3.5rem)]">
            <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-naslov`} className="text-sitno font-bold">Naslov</label>
                <input
                    id={`${id}-naslov`}
                    type="text"
                    value={naslov}
                    onChange={(e) => podesiNaslov(e.target.value)}
                    className={KLASE_POLJA}
                    placeholder="Naslov objave"
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <span className="text-sitno font-bold">Tekst</span>
                <EditorTeksta
                    vrednost={sadrzaj}
                    podesiVrednost={podesiSadrzaj}
                    placeholder="Sadržaj objave (opciono)"
                    rows={5}
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-link`} className="text-sitno font-bold">Link (opciono)</label>
                <input
                    id={`${id}-link`}
                    type="url"
                    value={link}
                    onChange={(e) => podesiLink(e.target.value)}
                    className={KLASE_POLJA}
                    placeholder="https://..."
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-slika`} className="text-sitno font-bold">Slika (opciono)</label>
                {imaPostojecuSliku && (
                    <div className="flex items-center gap-3">
                        <img src={objava.slika} alt="" className="h-14 w-14 rounded-polje object-cover" />
                        <button type="button" onClick={() => podesiUkloniSliku(true)} className={`${TEKST_DUGME} text-greska`}>
                            Ukloni postojeću sliku
                        </button>
                    </div>
                )}
                <input
                    id={`${id}-slika`}
                    type="file"
                    accept="image/*"
                    onChange={(e) => { podesiSliku(e.target.files?.[0] ?? null); podesiUkloniSliku(false); }}
                    className="w-full text-sitno file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-dugme file:border-2 file:border-solid file:border-tekst file:bg-transparent file:px-4 file:font-bold file:text-tekst"
                />
            </div>

            <AnketaGraditelj stanje={anketaStanje} podesiStanje={podesiAnketaStanje} />

            <button
                type="button"
                onClick={obradiSlanje}
                disabled={!naslov.trim() || cuva}
                className={`${GLAVNO_DUGME} sm:self-end`}
            >
                {cuva ? 'Čuvanje...' : (objava ? 'Sačuvaj izmene' : 'Objavi')}
            </button>
        </div>
    );
}
