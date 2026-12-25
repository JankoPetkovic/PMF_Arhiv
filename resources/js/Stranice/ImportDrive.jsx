import { useState, useEffect, useRef } from "react";
import { usePage, router } from "@inertiajs/react";
import Navbar from "../Komponente/Alati/Navbar";
import CustomSelect from "../Komponente/Alati/CustomSelect";
import { SpisakMaterijala } from "../Komponente/PostojeciMaterijali";
import ServisDriveImporta from "../PomocniAlati/Servisi/ServisDriveImporta";
import ServisPodtipovaMaterijala from "../PomocniAlati/Servisi/ServisPodtipovaMaterijala";
import ServisSmerova from "../PomocniAlati/Servisi/ServisSmerova";
import { generisiSkolskeGodine } from "../PomocniAlati/SkolskeGodine";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { Tooltip, CircularProgress, LinearProgress } from "@mui/material";
import { FaArrowLeft, FaCheck, FaTimes, FaExclamationTriangle } from "react-icons/fa";
import { IoCloudDownload } from "react-icons/io5";
import { KLASE_POLJA, GLAVNO_DUGME, SPOREDNO_DUGME, TEKST_DUGME, IVICNO_DUGME } from "../PomocniAlati/klaseFormi";

const PO_STRANICI = 20;
const BATCH_VELICINA = 10;
const skolskeGodine = generisiSkolskeGodine();

function formatirajVelicinu(bytes) {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extractFolderId(input) {
    const match = input.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : input.trim();
}

function stavkaJeSpremna(s) {
    return s.izabrana && s.predmet && s.podtip && s.skolskaGodina;
}

const KARTICA = 'flex flex-col gap-4 rounded-ploca bg-list p-4 sm:p-6';

// Pozadina i zaglavlje stranice, zajednički za sva tri koraka.
function Okvir({ children }) {
    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1100px] flex-col gap-4 px-3 pt-4 pb-16 sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-ploca bg-akcija-drive px-4 py-3 text-white sm:px-6 sm:py-4">
                        <h1 className="text-h1">Uvoz sa Drive-a</h1>
                        <p className="text-sitno">Preuzima fajlove sa Google Drive-a i objavljuje ih u arhiv</p>
                    </div>
                    {children}
                </main>
            </div>
        </div>
    );
}

export default function ImportDrive() {
    const { tipoviMaterijala } = usePage().props;

    const [korak, setKorak] = useState(1);
    // Veza poslata na odobrenje otvara ovu stranicu sa ?folder=…&smer=… (AdminMaterijali).
    const [upit] = useState(() => new URLSearchParams(window.location.search));
    const [folderInput, setFolderInput] = useState(upit.get('folder') ?? '');
    const [ucitava, setUcitava] = useState(false);
    const [stavke, setStavke] = useState([]);
    const [predmeti, setPredmeti] = useState([]);
    const [stranica, setStranica] = useState(0);

    // smer za koji se uvozi (ograničava pogađanje predmeta)
    const [smerovi, setSmerovi] = useState([]);
    const [izabranSmer, setIzabranSmer] = useState(null);

    // filteri
    const [filterNaziv, setFilterNaziv] = useState('');
    const [filterDuplikati, setFilterDuplikati] = useState('svi'); // 'svi' | 'samo' | 'bez'

    // bulk akcije
    const [bulkPredmet, setBulkPredmet] = useState(null);
    const [bulkTip, setBulkTip] = useState(null);
    const [bulkPodtip, setBulkPodtip] = useState(null);
    const [bulkSkolskaGodina, setBulkSkolskaGodina] = useState(null);
    const [bulkPodtipovi, setBulkPodtipovi] = useState([]);

    // import progress
    const [uvoziPodatke, setUvoziPodatke] = useState(false);
    const [uvozBrojac, setUvozBrojac] = useState({ obradjeno: 0, ukupno: 0 });
    const [rezultati, setRezultati] = useState(null);

    const podtipoviCache = useRef({});

    const uzmiPodtipove = async (tipId) => {
        if (podtipoviCache.current[tipId]) return podtipoviCache.current[tipId];
        const data = await ServisPodtipovaMaterijala.vratiPodTipoveMaterijala({ tip_materijala_id: tipId });
        const lista = Array.isArray(data) ? data : [];
        podtipoviCache.current[tipId] = lista;
        return lista;
    };

    useEffect(() => {
        if (!bulkTip) { setBulkPodtip(null); setBulkPodtipovi([]); return; }
        uzmiPodtipove(bulkTip.tip_materijala_id).then(setBulkPodtipovi);
    }, [bulkTip]);

    // vrati se na prvu stranicu kad se promeni filter
    useEffect(() => { setStranica(0); }, [filterNaziv, filterDuplikati]);

    // učitaj smerove za izbor
    useEffect(() => {
        ServisSmerova.vratiSmerove({ poStranici: 100 })
            .then(lista => {
                const svi = Array.isArray(lista) ? lista : [];
                setSmerovi(svi);
                setIzabranSmer(prethodni => prethodni ?? svi.find(s => s.smer_id === Number(upit.get('smer'))) ?? null);
            })
            .catch(() => setSmerovi([]));
    }, []);

    const ucitajFajlove = async () => {
        const id = extractFolderId(folderInput);
        if (!id || !izabranSmer) return;
        setUcitava(true);
        try {
            const data = await ServisDriveImporta.vratiFajlove(id, izabranSmer.smer_id);
            setPredmeti(data.predmeti.map(p => ({ ...p, id: p.predmet_id })));
            setStavke(data.fajlovi.map((f) => ({
                id: crypto.randomUUID(),
                drive_id: f.drive_id,
                naziv: f.naziv,
                velicina: f.velicina,
                putanja: f.putanja,
                predlozena_godina: f.predlozena_godina,
                predmet: f.predlozen_predmet || null,
                tip: null,
                podtip: null,
                podtipovi: [],
                skolskaGodina: null,
                izabrana: false,
                vecPostoji: f.vec_postoji || false,
                vecObjavljen: f.vec_objavljen,
            })));
            setStranica(0);
            setKorak(2);
        } catch (_) {
        } finally {
            setUcitava(false);
        }
    };

    const azurirajStavku = (id, izmene) => {
        setStavke(prev => prev.map(s => s.id === id ? { ...s, ...izmene } : s));
    };

    // Ručno označavanje/skidanje statusa "već dodat". Kad se označi kao dodat,
    // automatski se isključuje iz uvoza.
    const prebaciVecPostoji = (id) => {
        setStavke(prev => prev.map(s => {
            if (s.id !== id) return s;
            const novo = !s.vecPostoji;
            return { ...s, vecPostoji: novo, izabrana: novo ? false : s.izabrana };
        }));
    };

    const azurirajTip = async (id, noviTip) => {
        const podtipovi = noviTip ? await uzmiPodtipove(noviTip.tip_materijala_id) : [];
        azurirajStavku(id, { tip: noviTip, podtip: null, podtipovi });
    };

    const primeniBulk = () => {
        if (!bulkPredmet && !bulkTip && !bulkPodtip && !bulkSkolskaGodina) return;
        setStavke(prev => prev.map(s => {
            if (!s.izabrana) return s;
            const izmene = {};
            if (bulkPredmet) izmene.predmet = bulkPredmet;
            if (bulkTip) { izmene.tip = bulkTip; izmene.podtipovi = bulkPodtipovi; if (s.tip?.tip_materijala_id !== bulkTip.tip_materijala_id) izmene.podtip = null; }
            if (bulkPodtip) izmene.podtip = bulkPodtip;
            if (bulkSkolskaGodina) izmene.skolskaGodina = bulkSkolskaGodina;
            return { ...s, ...izmene };
        }));
        prikaziToastNotifikaciju('Primenjeno na izabrane fajlove', TipToastNotifikacije.Uspesno);
    };

    const obradiUvoz = async () => {
        const stavkeZaUvoz = stavke.filter(stavkaJeSpremna);
        if (stavkeZaUvoz.length === 0) return;

        setUvoziPodatke(true);
        setUvozBrojac({ obradjeno: 0, ukupno: stavkeZaUvoz.length });

        let ukupnoUspesnih = 0;
        let sveGreske = [];
        const uvezeniIds = [];
        const duplikatiIds = new Set();

        for (let i = 0; i < stavkeZaUvoz.length; i += BATCH_VELICINA) {
            const batch = stavkeZaUvoz.slice(i, i + BATCH_VELICINA);
            try {
                const rez = await ServisDriveImporta.uvezi(batch.map(s => ({
                    drive_id: s.drive_id,
                    naziv: s.naziv,
                    predmet_id: s.predmet.predmet_id,
                    podtip_materijala_id: s.podtip.podtip_materijala_id,
                    skolska_godina: s.skolskaGodina.naziv,
                })));
                ukupnoUspesnih += rez.uspesnih;
                sveGreske = [...sveGreske, ...rez.gresaka];
                const greske = new Map(rez.gresaka.map(g => [g.drive_id, g]));
                batch.forEach(s => {
                    const greska = greske.get(s.drive_id);
                    if (!greska) uvezeniIds.push(s.id);
                    else if (greska.vec_postoji) duplikatiIds.add(s.id);
                });
            } catch (_) {}
            setUvozBrojac({ obradjeno: Math.min(i + BATCH_VELICINA, stavkeZaUvoz.length), ukupno: stavkeZaUvoz.length });
        }

        // ukloni uspešno uvezene fajlove iz liste da se ne uvezu ponovo
        const uvezeniSet = new Set(uvezeniIds);
        setStavke(prev => prev
            .filter(s => !uvezeniSet.has(s.id))
            .map(s => duplikatiIds.has(s.id) ? { ...s, vecPostoji: true, izabrana: false } : s));

        setRezultati({ uspesnih: ukupnoUspesnih, gresaka: sveGreske });
        setUvoziPodatke(false);
        setKorak(3);
    };

    const spremnihZaUvoz = stavke.filter(stavkaJeSpremna).length;
    const preskocenih = stavke.filter(s => !s.izabrana).length;
    const nedostajuPodaci = stavke.filter(s => s.izabrana && !stavkaJeSpremna(s)).length;

    const filtriraneStavke = stavke.filter(s => {
        if (filterNaziv && !s.naziv.toLowerCase().includes(filterNaziv.toLowerCase())) return false;
        if (filterDuplikati === 'samo' && !s.vecPostoji) return false;
        if (filterDuplikati === 'bez' && s.vecPostoji) return false;
        return true;
    });

    const straniceFajlovi = filtriraneStavke.slice(stranica * PO_STRANICI, (stranica + 1) * PO_STRANICI);
    const ukupnoStranica = Math.ceil(filtriraneStavke.length / PO_STRANICI);

    const oznaciStranicu = (izabrana) => {
        const idsNaStranici = new Set(straniceFajlovi.map(s => s.id));
        setStavke(prev => prev.map(s => idsNaStranici.has(s.id) ? { ...s, izabrana } : s));
    };

    const posaljiFolder = (dogadjaj) => {
        dogadjaj.preventDefault();
        if (folderInput.trim() && izabranSmer && !ucitava) ucitajFajlove();
    };

    const imaBulkIzbor = bulkPredmet || bulkTip || bulkPodtip || bulkSkolskaGodina;

    // ── Korak 1: Unos folder ID ──────────────────────────────────────────────
    if (korak === 1) {
        return (
            <Okvir>
                <div className={KARTICA}>
                    <button type="button" onClick={() => router.visit('/')} className={`${TEKST_DUGME} flex items-center gap-2 self-start`}>
                        <FaArrowLeft size={12} aria-hidden="true" /> Na početnu
                    </button>

                    <form noValidate onSubmit={posaljiFolder} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1">
                            <span className="text-sitno font-bold">Smer za koji uvozite</span>
                            <CustomSelect
                                klase="w-full"
                                opcije={smerovi}
                                vrednost={izabranSmer}
                                podesiSelektovaneOpcije={setIzabranSmer}
                                labela="Izaberi smer"
                                imeOpcije="naziv_smera"
                                nazivPlus="departman"
                            />
                            <span className="text-sitno text-tekst-2">Predmeti se pogađaju samo iz izabranog smera</span>
                        </div>

                        <label className="flex flex-col gap-1">
                            <span className="text-sitno font-bold">Veza ili ID Google Drive foldera</span>
                            <input
                                type="text"
                                value={folderInput}
                                onChange={e => setFolderInput(e.target.value)}
                                placeholder="https://drive.google.com/drive/folders/…"
                                className={KLASE_POLJA}
                            />
                            <span className="text-sitno text-tekst-2">Nalepite celu vezu ili samo ID foldera</span>
                        </label>

                        <button
                            type="submit"
                            disabled={!folderInput.trim() || !izabranSmer || ucitava}
                            aria-busy={ucitava}
                            className={`${GLAVNO_DUGME} self-stretch sm:self-start`}
                        >
                            {ucitava ? <><CircularProgress size={16} color="inherit" /> Učitavam folder…</> : 'Prikaži fajlove'}
                        </button>
                    </form>

                    <div className="rounded-polje border-2 border-linija p-4 text-sitno">
                        <p className="font-bold">Pre nego što nastaviš:</p>
                        <ul className="list-disc pl-5">
                            <li>Folder mora biti podeljen sa service account email adresom</li>
                            <li>Fajlovi tipa Google Docs/Sheets/Slides se automatski preskaču</li>
                            <li>Kredenšijal fajl treba biti na: <code className="break-all">storage/app/google-credentials.json</code></li>
                        </ul>
                    </div>
                </div>
            </Okvir>
        );
    }

    // ── Korak 3: Rezultati ───────────────────────────────────────────────────
    if (korak === 3) {
        return (
            <Okvir>
                <div className={KARTICA}>
                    <div role="status">
                        <h2 className="text-h2">Uvoz je završen</h2>
                        <p className="flex items-center gap-2 font-bold text-uspeh">
                            <FaCheck aria-hidden="true" /> Uspešno uvezeno fajlova: {rezultati.uspesnih}
                        </p>
                    </div>

                    {rezultati.gresaka.length > 0 && (
                        <div>
                            <p className="flex items-center gap-2 font-bold text-greska">
                                <FaExclamationTriangle aria-hidden="true" /> Greške ({rezultati.gresaka.length})
                            </p>
                            <ul className="mt-2 max-h-64 overflow-y-auto">
                                {rezultati.gresaka.map((g, i) => (
                                    <li key={i} className="border-t border-linija py-2 text-sitno [overflow-wrap:anywhere]">
                                        <span className="font-bold">{g.naziv}</span>: <span className="text-greska">{g.greska}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        <button
                            type="button"
                            onClick={() => { setRezultati(null); setStranica(0); setKorak(2); }}
                            disabled={stavke.length === 0}
                            className={GLAVNO_DUGME}
                        >
                            Nastavi sa uvozom
                        </button>
                        <button
                            type="button"
                            onClick={() => { setKorak(1); setStavke([]); setFolderInput(''); setRezultati(null); }}
                            className={SPOREDNO_DUGME}
                        >
                            Drugi folder
                        </button>
                        <button type="button" onClick={() => router.visit('/')} className={SPOREDNO_DUGME}>
                            Na početnu
                        </button>
                    </div>
                </div>
            </Okvir>
        );
    }

    // ── Korak 2: Pregled fajlova ─────────────────────────────────────────────
    return (
        <Okvir>
            {/* Progress overlay */}
            {uvoziPodatke && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div role="status" className="flex w-full max-w-sm flex-col gap-3 rounded-ploca bg-list p-6">
                        <p className="text-h3">Uvoz je u toku…</p>
                        <p className="text-sitno tabular-nums">{uvozBrojac.obradjeno} / {uvozBrojac.ukupno} fajlova</p>
                        <LinearProgress
                            aria-label="Uvoz"
                            variant="determinate"
                            value={uvozBrojac.ukupno ? (uvozBrojac.obradjeno / uvozBrojac.ukupno) * 100 : 0}
                        />
                        <p className="text-sitno text-tekst-2">Ne zatvarajte stranicu dok se uvoz ne završi.</p>
                    </div>
                </div>
            )}

            <div className={KARTICA}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-h2">Pregled fajlova</h2>
                        <p className="text-sitno text-tekst-2">
                            Ukupno: <strong className="text-tekst">{stavke.length}</strong> ·{' '}
                            Spremno: <strong className="text-uspeh">{spremnihZaUvoz}</strong> ·{' '}
                            Nedostaju podaci: <strong className="text-greska">{nedostajuPodaci}</strong> ·{' '}
                            Preskočeno: <strong className="text-tekst">{preskocenih}</strong>
                        </p>
                    </div>
                    <button type="button" onClick={() => setKorak(1)} className={IVICNO_DUGME}>
                        <FaArrowLeft size={12} aria-hidden="true" /> Drugi folder
                    </button>
                </div>

                {/* Bulk akcije */}
                <fieldset className="min-w-0 rounded-polje border-2 border-linija p-3 sm:p-4">
                    <legend className="px-1.5 text-h3">Primeni na izabrane fajlove</legend>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <CustomSelect
                            klase="min-w-0"
                            opcije={predmeti}
                            vrednost={bulkPredmet}
                            podesiSelektovaneOpcije={setBulkPredmet}
                            labela="Predmet"
                            imeOpcije="naziv"
                            nazivPlus="smer"
                            velicina="small"
                        />
                        <CustomSelect
                            klase="min-w-0"
                            opcije={tipoviMaterijala}
                            vrednost={bulkTip}
                            podesiSelektovaneOpcije={setBulkTip}
                            labela="Tip materijala"
                            velicina="small"
                        />
                        <CustomSelect
                            klase="min-w-0"
                            opcije={bulkPodtipovi}
                            vrednost={bulkPodtip}
                            podesiSelektovaneOpcije={setBulkPodtip}
                            labela="Podtip"
                            zakljucana={!bulkTip}
                            tooltipTekst="Izaberi tip materijala!"
                            velicina="small"
                        />
                        <CustomSelect
                            klase="min-w-0"
                            opcije={skolskeGodine}
                            vrednost={bulkSkolskaGodina}
                            podesiSelektovaneOpcije={setBulkSkolskaGodina}
                            labela="Školska godina"
                            velicina="small"
                        />
                    </div>
                    <button type="button" onClick={primeniBulk} disabled={!imaBulkIzbor} className={`${IVICNO_DUGME} mt-3`}>
                        Primeni na izabrane
                    </button>
                </fieldset>

                {/* Filteri */}
                <div className="flex flex-col gap-3">
                    <input
                        type="search"
                        value={filterNaziv}
                        onChange={e => setFilterNaziv(e.target.value)}
                        aria-label="Filtriraj po nazivu fajla"
                        placeholder="Filtriraj po nazivu fajla"
                        className={KLASE_POLJA}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        {[
                            { kljuc: 'svi', tekst: 'Svi' },
                            { kljuc: 'samo', tekst: 'Samo duplikati' },
                            { kljuc: 'bez', tekst: 'Bez duplikata' },
                        ].map(opcija => (
                            <button
                                key={opcija.kljuc}
                                type="button"
                                aria-pressed={filterDuplikati === opcija.kljuc}
                                onClick={() => setFilterDuplikati(opcija.kljuc)}
                                className={`min-h-11 cursor-pointer rounded-dugme border-2 border-tekst px-4 text-sitno font-bold ${
                                    filterDuplikati === opcija.kljuc ? 'bg-tekst text-list' : ''
                                }`}
                            >
                                {opcija.tekst}
                            </button>
                        ))}
                        {(filterNaziv || filterDuplikati !== 'svi') && (
                            <>
                                <span className="text-sitno text-tekst-2">
                                    Prikazano: <strong>{filtriraneStavke.length}</strong> / {stavke.length}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => { setFilterNaziv(''); setFilterDuplikati('svi'); }}
                                    className={TEKST_DUGME}
                                >
                                    Poništi filtere
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Fajlovi */}
                <div>
                    <div className="flex flex-wrap gap-4 pb-1">
                        <button type="button" onClick={() => oznaciStranicu(true)} className={TEKST_DUGME}>
                            Čekiraj sve
                        </button>
                        <button type="button" onClick={() => oznaciStranicu(false)} className={TEKST_DUGME}>
                            Odčekiraj sve
                        </button>
                    </div>

                    {straniceFajlovi.length === 0 ? (
                        <p className="border-t border-linija py-6 text-center font-bold">
                            Nema fajlova koji odgovaraju filteru
                        </p>
                    ) : (
                        <ul>
                            {straniceFajlovi.map((stavka) => (
                                <StavkaUvoza
                                    key={stavka.id}
                                    stavka={stavka}
                                    predmeti={predmeti}
                                    tipoviMaterijala={tipoviMaterijala}
                                    skolskeGodine={skolskeGodine}
                                    onAzurirajTip={azurirajTip}
                                    onAzuriraj={azurirajStavku}
                                    onPrebaciVecPostoji={prebaciVecPostoji}
                                />
                            ))}
                        </ul>
                    )}
                </div>

                {/* Paginacija */}
                {ukupnoStranica > 1 && (
                    <div className="flex items-center justify-end gap-3">
                        <span className="text-sitno tabular-nums">
                            {stranica + 1} / {ukupnoStranica}
                        </span>
                        <button
                            type="button"
                            onClick={() => setStranica(p => Math.max(0, p - 1))}
                            disabled={stranica === 0}
                            aria-label="Prethodna strana"
                            className={`${IVICNO_DUGME} min-w-11`}
                        >
                            ‹
                        </button>
                        <button
                            type="button"
                            onClick={() => setStranica(p => Math.min(ukupnoStranica - 1, p + 1))}
                            disabled={stranica === ukupnoStranica - 1}
                            aria-label="Sledeća strana"
                            className={`${IVICNO_DUGME} min-w-11`}
                        >
                            ›
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={obradiUvoz}
                    disabled={spremnihZaUvoz === 0 || uvoziPodatke}
                    className={`${GLAVNO_DUGME} self-stretch sm:self-start`}
                >
                    <IoCloudDownload size={18} aria-hidden="true" />
                    Uvezi {spremnihZaUvoz > 0 ? spremnihZaUvoz : ''} fajlova
                </button>
            </div>
        </Okvir>
    );
}

function StavkaUvoza({ stavka, predmeti, tipoviMaterijala, skolskeGodine, onAzurirajTip, onAzuriraj, onPrebaciVecPostoji }) {
    const spreman = stavkaJeSpremna(stavka);

    return (
        <li className="flex flex-col gap-2 border-t border-linija py-3">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                <label className="flex min-h-11 min-w-0 flex-1 basis-60 cursor-pointer items-center gap-3">
                    <input
                        type="checkbox"
                        checked={stavka.izabrana}
                        onChange={e => onAzuriraj(stavka.id, { izabrana: e.target.checked })}
                        className="size-5.5 shrink-0 cursor-pointer"
                    />
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                        <span className="block font-bold">{stavka.naziv}</span>
                        <span className="block text-sitno text-tekst-2">
                            {stavka.putanja || '/'} {stavka.velicina ? `· ${formatirajVelicinu(stavka.velicina)}` : ''}
                        </span>
                    </span>
                </label>

                <span className={`flex min-h-11 items-center gap-1.5 text-sitno font-bold ${
                    !stavka.izabrana ? 'text-tekst-2' : spreman ? 'text-uspeh' : 'text-greska'
                }`}>
                    {!stavka.izabrana ? (
                        <><FaTimes aria-hidden="true" /> Preskočeno</>
                    ) : spreman ? (
                        <><FaCheck aria-hidden="true" /> Spremno</>
                    ) : (
                        <><FaExclamationTriangle aria-hidden="true" /> Nedostaju podaci</>
                    )}
                </span>

                {stavka.vecPostoji ? (
                    <Tooltip title="Označeno kao već dodato — klikni da skineš oznaku" arrow placement="top">
                        <button
                            type="button"
                            onClick={() => onPrebaciVecPostoji(stavka.id)}
                            className={`${IVICNO_DUGME} border-greska text-greska`}
                        >
                            <FaExclamationTriangle size={12} aria-hidden="true" /> Već dodat
                        </button>
                    </Tooltip>
                ) : (
                    <Tooltip title="Označi kao već dodato u arhiv" arrow placement="top">
                        <button type="button" onClick={() => onPrebaciVecPostoji(stavka.id)} className={TEKST_DUGME}>
                            Označi kao dodat
                        </button>
                    </Tooltip>
                )}
            </div>

            {stavka.vecObjavljen.length > 0 && (
                <div className="text-sitno">
                    <p className="font-bold text-greska">Isti fajl je već u arhivi:</p>
                    <SpisakMaterijala
                        materijali={stavka.vecObjavljen}
                        opis={(m) => `${m.smer}, ${m.predmet}, ${m.podtip}, ${m.skolska_godina}`}
                    />
                </div>
            )}

            {stavka.izabrana && (
                <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                    <CustomSelect
                        klase="min-w-0"
                        opcije={predmeti}
                        vrednost={stavka.predmet}
                        podesiSelektovaneOpcije={val => onAzuriraj(stavka.id, { predmet: val })}
                        labela="Predmet"
                        imeOpcije="naziv"
                        nazivPlus="smer"
                        velicina="small"
                    />
                    <CustomSelect
                        klase="min-w-0"
                        opcije={tipoviMaterijala}
                        vrednost={stavka.tip}
                        podesiSelektovaneOpcije={val => onAzurirajTip(stavka.id, val)}
                        labela="Tip"
                        velicina="small"
                    />
                    <CustomSelect
                        klase="min-w-0"
                        opcije={stavka.podtipovi}
                        vrednost={stavka.podtip}
                        podesiSelektovaneOpcije={val => onAzuriraj(stavka.id, { podtip: val })}
                        labela="Podtip"
                        zakljucana={!stavka.tip}
                        tooltipTekst="Izaberi tip!"
                        velicina="small"
                    />
                    <CustomSelect
                        klase="min-w-0"
                        opcije={skolskeGodine}
                        vrednost={stavka.skolskaGodina}
                        podesiSelektovaneOpcije={val => onAzuriraj(stavka.id, { skolskaGodina: val })}
                        labela="Školska godina"
                        velicina="small"
                    />
                </div>
            )}
        </li>
    );
}
