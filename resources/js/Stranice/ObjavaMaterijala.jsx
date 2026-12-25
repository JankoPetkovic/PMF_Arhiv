import CustomSelect from "../Komponente/Alati/CustomSelect";
import FajlUploader from "../Komponente/Alati/FajlUploader";
import PostojeciMaterijali from "../Komponente/PostojeciMaterijali";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";
import ServisSmerova from "../PomocniAlati/Servisi/ServisSmerova";
import ServisDepartmana from "../PomocniAlati/Servisi/ServisDepartmana";
import ServisNivoaStudija from "../PomocniAlati/Servisi/ServisNivoaStudija";
import ServisTipovaMaterijala from "../PomocniAlati/Servisi/ServisTipovaMaterijala";
import { jeDriveVeza, prekidaSlanje, problemFajla, razlogGreske } from "../PomocniAlati/slanjeMaterijala";
import { koristiGlobalniKontekst } from "../Konteksti";
import { useMetapodaciMaterijala } from "../PomocniAlati/Hooks/useMetapodaciMaterijala";
import { objaviPromenuMaterijala } from "../PomocniAlati/dogadjajiMaterijala";
import { useState, useEffect } from "react";
import { FaTimes, FaEdit } from "react-icons/fa";
import { IoCloudUpload } from "react-icons/io5";
import { izgledDepartmana } from "../PomocniAlati/izgledDepartmana";
import { GLAVNO_DUGME, KLASE_POLJA, SPOREDNO_DUGME } from "../PomocniAlati/klaseFormi";
import { Link, router, usePage } from "@inertiajs/react";

const ZABRANJENI_ZNAKOVI = /[\\\/:*?"<>|]/;
const REZERVISANA_IMENA = [
    'CON', 'PRN', 'AUX', 'NUL',
    ...Array.from({ length: 9 }, (_, i) => `COM${i + 1}`),
    ...Array.from({ length: 9 }, (_, i) => `LPT${i + 1}`),
];

function imaNedozvoljeneKaraktere(naziv) {
    const nazivBezEkstenzije = naziv.split('.').slice(0, -1).join('.');
    return (
        ZABRANJENI_ZNAKOVI.test(naziv) ||
        REZERVISANA_IMENA.includes(nazivBezEkstenzije.toUpperCase()) ||
        naziv.trim() === '' ||
        naziv.endsWith(' ') ||
        naziv.endsWith('.')
    );
}

function formatirajVelicinu(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function IkonicaFajla({ naziv }) {
    const delovi = naziv.split('.');
    const vrsta = delovi.length > 1 ? delovi.pop().slice(0, 4).toUpperCase() : '?';
    return (
        <svg width="36" height="46" viewBox="0 0 56 72" aria-hidden="true" className="shrink-0">
            <path d="M2 2h36l16 16v52H2z" fill="#fff" stroke="#c9ccd2" strokeWidth="2" />
            <path d="M38 2v16h16" fill="#eceef2" stroke="#c9ccd2" strokeWidth="2" />
            <text x="28" y="54" textAnchor="middle" fontWeight="700" fontSize="15" fill="#c40f0f">{vrsta}</text>
        </svg>
    );
}

/**
 * Forma za slanje materijala. Verifikovan nalog objavljuje odmah; gost i neverifikovan nalog
 * šalju na odobrenje, a mogu da pošalju i vezu ka Drive folderu.
 *
 * @param pocetno  unapred popunjeno: { smer, predmet, tip, podtip, skolskaGodina } (vidi otvoriSlanje)
 */
export default function ObjavaMaterijala({ podesiPrikazDialoga, otvoriRegistraciju, pocetno = {} }) {
    const { ulogovanKorisnik, maksFajlBajtova } = usePage().props;
    const { podaci, podesiPodatke } = koristiGlobalniKontekst();
    const verifikovan = !!ulogovanKorisnik?.status_verifikacije?.verifikovan;

    const korisnikSmerovi = ulogovanKorisnik?.smerovi_korisnika ?? [];
    const [pocetniSmer] = useState(pocetno.smer ?? korisnikSmerovi[0] ?? null);
    const pocetnaGodina = pocetno.predmet?.godina;

    // Spiskovi za izbor stižu sa početne ili stranice smera; na ostalim stranicama se učitavaju ovde.
    useEffect(() => {
        const dopuni = (polje, ucitaj) => {
            if (podaci[polje]?.length) return;
            ucitaj()
                .then((lista) => podesiPodatke((prethodni) => ({ ...prethodni, [polje]: lista })))
                .catch(() => {}); // Servis je već prikazao grešku.
        };
        dopuni('dostupniDepartmani', ServisDepartmana.vratiDepartmane);
        dopuni('dostupniNivoiStudija', ServisNivoaStudija.vratiNivoeStudija);
        dopuni('dostupniTipoviMaterijala', ServisTipovaMaterijala.vratiTipoveMaterijala);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const [korak, podesiKorak] = useState(1);

    // ── Fajlovi ──────────────────────────────────────────────────
    const [stavkeFajlova, podesiStavkeFajlova] = useState([]);

    const dodajFajlove = (noviFajlovi) => {
        const novaStavke = noviFajlovi.map(f => ({
            id: crypto.randomUUID(),
            fajl: f,
            naziv: f.name,
        }));
        podesiStavkeFajlova(prev => [...prev, ...novaStavke]);
    };

    const ukloniFajl = (id) =>
        podesiStavkeFajlova(prev => prev.filter(s => s.id !== id));

    const azurirajNaziv = (id, noviNaziv) =>
        podesiStavkeFajlova(prev =>
            prev.map(s => s.id === id ? { ...s, naziv: noviNaziv, greska: null, postojeci: null } : s)
        );

    const problemStavke = (stavka) => imaNedozvoljeneKaraktere(stavka.naziv)
        ? 'Naziv sadrži nedozvoljene karaktere'
        : problemFajla(stavka.naziv, stavka.fajl.size, maksFajlBajtova);

    // ── Veza ka Drive folderu (umesto fajlova ili uz njih) ───────
    const [unosVeze, podesiUnosVeze] = useState('');
    const [greskaVeze, podesiGreskuVeze] = useState(null);
    const veza = unosVeze.trim();

    // ── Smer: sa otvorene stranice, inače iz profila korisnika ───
    const [aktivniSmer, podesiAktivniSmer] = useState(pocetniSmer);
    // Bez ijednog od ta dva odmah se otvara izbor.
    const [urediSmer, podesiUrediSmer] = useState(!pocetniSmer);
    const ponudjeniSmerovi = korisnikSmerovi.some((s) => s.smer_id === aktivniSmer?.smer_id)
        ? korisnikSmerovi : [];
    const [editDepartman, podesiEditDepartman] = useState('');
    const [editNivoStudija, podesiEditNivoStudija] = useState('');
    const [editSmer, podesiEditSmer] = useState('');
    const [dostupniEditSmerovi, podesiDostupneEditSmerove] = useState([]);
    const [ucitavaSmerove, podesiUcitavaSmerove] = useState(false);

    // ── Metapodaci materijala (hook) ─────────────────────────────
    const {
        dostupneSkolskeGodine,
        dostupneGodine,
        izabranaGodina, podesiIzabranugodinu,
        dostupniPredmeti, izabraniPredmet, podesiIzabraniPredmet, ucitavaPredmete,
        izabraniTip: izabraniTipMaterijala,
        podesiIzabraniTip: podesiIzabraniTipMaterijala,
        dostupniPodtipovi,
        izabraniPodtip: izabraniPodTipMaterijala,
        podesiIzabraniPodtip: podesiIzabraniPodTipMaterijala,
        ucitavaPodtipove,
        izabranaSkolskaGodina, podesiIzabranaSkolskaGodinu,
    } = useMetapodaciMaterijala(aktivniSmer, {
        initialPredmetId: pocetno.predmet?.predmet_id,
        initialTipNaziv: pocetno.tip,
        initialPodtipNaziv: pocetno.podtip,
        initialSkolskaGodinaNaziv: pocetno.skolskaGodina,
    });

    // ── Upload ───────────────────────────────────────────────────
    const [uploading, podesiUploading] = useState(false);
    const [uploadBrojac, podesiUploadBrojac] = useState(0);
    // Posle slanja na odobrenje forma se zamenjuje potvrdom.
    const [poslatoNaOdobrenje, podesiPoslatoNaOdobrenje] = useState(false);

    // Kada se promeni smer — postavi godinu traženog predmeta ili iz profila (hook resetuje predmete)
    useEffect(() => {
        if (!aktivniSmer) { podesiIzabranugodinu(null); return; }
        const maxGodina = aktivniSmer.nivo_studija_id === 2 ? 2 : 3;
        const godinaVrednost = (aktivniSmer === pocetniSmer && pocetnaGodina)
            || Math.min(ulogovanKorisnik?.godina ?? 1, maxGodina);
        podesiIzabranugodinu({ naziv: `${godinaVrednost}. Godina`, vrednost: godinaVrednost });
    }, [aktivniSmer]); // eslint-disable-line react-hooks/exhaustive-deps

    // U edit kaskadi — učitaj smerove na osnovu departmana i nivoa
    useEffect(() => {
        podesiEditSmer('');
        podesiDostupneEditSmerove([]);
        if (!editDepartman || !editNivoStudija) return;
        podesiUcitavaSmerove(true);
        ServisSmerova.vratiSmerove({
            departman_id: editDepartman.departman_id,
            nivo_studija_id: editNivoStudija.nivo_studija_id,
        })
            .then(s => podesiDostupneEditSmerove(Array.isArray(s) ? s : []))
            .catch(() => podesiDostupneEditSmerove([]))
            .finally(() => podesiUcitavaSmerove(false));
    }, [editDepartman, editNivoStudija]);

    const primenIzaborSmera = () => {
        if (!editSmer || !editDepartman || !editNivoStudija) return;
        podesiAktivniSmer({
            smer_id: editSmer.smer_id,
            naziv_smera: editSmer.naziv_smera,
            departman_id: editDepartman.departman_id,
            departman: editDepartman.naziv,
            nivo_studija_id: editNivoStudija.nivo_studija_id,
            nivo_studija: editNivoStudija.nivo_studija,
        });
        podesiUrediSmer(false);
        podesiEditDepartman('');
        podesiEditNivoStudija('');
        podesiEditSmer('');
    };

    const otkaziIzmenuSmera = () => {
        podesiUrediSmer(false);
        podesiEditDepartman('');
        podesiEditNivoStudija('');
        podesiEditSmer('');
        podesiDostupneEditSmerove([]);
    };

    const imaFajlova = stavkeFajlova.length > 0;
    const sviFajloviValidni = () =>
        (imaFajlova || veza !== '') &&
        (veza === '' || jeDriveVeza(veza)) &&
        stavkeFajlova.every(s => !problemStavke(s));

    // Podtip i id moraju biti pravi redovi iz baze, ne samo unapred upisan naziv.
    const imaTip = izabraniTipMaterijala?.tip_materijala_id && izabraniPodTipMaterijala?.podtip_materijala_id;
    // Fajl za objavu traži sve; na odobrenje je dovoljan predmet, a uz samu vezu smer. Ostalo dopunjava admin.
    const mozePodaci = () =>
        !urediSmer && aktivniSmer && !ucitavaPredmete &&
        (!imaFajlova || (izabranaGodina && izabraniPredmet && izabranaSkolskaGodina && (!verifikovan || imaTip)));

    const podaciObjave = () => {
        const forma = new FormData();
        forma.append('departman', JSON.stringify({ naziv: aktivniSmer.departman }));
        forma.append('nivoStudija', JSON.stringify({
            nivo_studija_id: aktivniSmer.nivo_studija_id,
            nivo_studija: aktivniSmer.nivo_studija,
        }));
        forma.append('smer', JSON.stringify({
            smer_id: aktivniSmer.smer_id,
            naziv_smera: aktivniSmer.naziv_smera,
        }));
        forma.append('godina', JSON.stringify(izabranaGodina));
        forma.append('predmet', JSON.stringify(izabraniPredmet));
        forma.append('tipMaterijala', JSON.stringify(izabraniTipMaterijala));
        forma.append('podtipMaterijala', JSON.stringify(izabraniPodTipMaterijala));
        forma.append('akademskaGodina', izabranaSkolskaGodina.naziv);
        forma.append('korisnickiMejl', ulogovanKorisnik.korisnicki_email);
        return forma;
    };

    const podaciZaOdobrenje = () => {
        const forma = new FormData();
        const dodaj = (polje, vrednost) => vrednost && forma.append(polje, vrednost);
        dodaj('smer_id', aktivniSmer.smer_id);
        dodaj('predmet_id', izabraniPredmet?.predmet_id);
        dodaj('tip_materijala_id', izabraniTipMaterijala?.tip_materijala_id);
        dodaj('podtip_materijala_id', izabraniPodTipMaterijala?.podtip_materijala_id);
        dodaj('skolska_godina', izabranaSkolskaGodina?.naziv);
        return forma;
    };

    const posaljiFajl = ({ fajl, naziv }) => {
        const fajlZaUpload = naziv !== fajl.name
            ? new File([fajl], naziv, { type: fajl.type, lastModified: fajl.lastModified })
            : fajl;
        const forma = verifikovan ? podaciObjave() : podaciZaOdobrenje();
        forma.append('fajl', fajlZaUpload);
        return verifikovan ? ServisMaterijala.sacuvajMaterijal(forma) : ServisMaterijala.posaljiNaOdobrenje(forma);
    };

    const obradiObjavu = async () => {
        if (!mozePodaci() || !sviFajloviValidni() || uploading) return;
        podesiUploading(true);

        // Neuspeli fajlovi ostaju u formi, svaki sa svojim razlogom; uspeli se sklanjaju da se ne pošalju dvaput.
        const neuspeli = [];
        const naDrugimPredmetima = new Set();
        let prekid = null;
        for (const [i, stavka] of stavkeFajlova.entries()) {
            if (prekid) { neuspeli.push({ ...stavka, greska: prekid }); continue; }
            podesiUploadBrojac(i + 1);
            try {
                const odgovor = await posaljiFajl(stavka);
                odgovor?.na_drugim_predmetima?.forEach((m) => naDrugimPredmetima.add(`${m.predmet} (${m.smer})`));
            } catch (greska) {
                const razlog = razlogGreske(greska);
                neuspeli.push({ ...stavka, greska: razlog, postojeci: greska.response?.data?.postojeci });
                if (prekidaSlanje(greska)) prekid = razlog;
            }
        }
        const uspesnih = stavkeFajlova.length - neuspeli.length;

        let vezaPoslata = false;
        let novaGreskaVeze = prekid;
        if (veza && !prekid) {
            try {
                const forma = podaciZaOdobrenje();
                forma.append('veza', veza);
                await ServisMaterijala.posaljiNaOdobrenje(forma);
                vezaPoslata = true;
            } catch (greska) {
                novaGreskaVeze = razlogGreske(greska);
            }
        }

        if (verifikovan && uspesnih > 0) {
            prikaziToastNotifikaciju(
                uspesnih === 1 ? 'Materijal je uspešno objavljen' : `Uspešno objavljeno materijala: ${uspesnih}`,
                TipToastNotifikacije.Uspesno
            );
            if (naDrugimPredmetima.size > 0) {
                prikaziToastNotifikaciju(`Isti fajl već postoji i ovde: ${[...naDrugimPredmetima].join(', ')}`, TipToastNotifikacije.Info);
            }
            objaviPromenuMaterijala();
            router.reload();
        }

        podesiUploading(false);
        podesiStavkeFajlova(neuspeli);
        if (vezaPoslata) podesiUnosVeze('');
        podesiGreskuVeze(veza && !vezaPoslata ? novaGreskaVeze : null);

        if (neuspeli.length > 0 || (veza && !vezaPoslata)) {
            podesiKorak(1);
        } else if (vezaPoslata || !verifikovan) {
            podesiPoslatoNaOdobrenje(true);
        } else {
            podesiPrikazDialoga(false);
        }
    };

    // ── Prikaz ───────────────────────────────────────────────────
    const bojaDepartmana = izgledDepartmana(aktivniSmer?.departman).pozadina;
    const putanja = [
        aktivniSmer?.departman,
        aktivniSmer?.naziv_smera,
        izabraniPredmet?.naziv,
        izabraniPredmet && izabraniPodTipMaterijala?.naziv,
        izabraniPredmet && izabranaSkolskaGodina?.naziv,
    ].filter(Boolean).join(' / ') || 'Predmet još nije izabran';
    const imaNeuspelih = greskaVeze || stavkeFajlova.some((s) => s.greska);

    const koraci = [
        { broj: 1, naziv: 'Fajlovi', zakljucan: uploading },
        { broj: 2, naziv: 'Predmet', zakljucan: !sviFajloviValidni() },
    ];

    // Korak 1: izbor fajlova
    const sadrzajFajlova = (
        <>
            {imaNeuspelih && (
                <p role="alert" className="rounded-polje border-2 border-greska bg-list p-3 font-bold">
                    Nije sve poslato. Ono što nije prošlo je ovde, sa razlogom, a izabrani podaci su sačuvani.
                </p>
            )}

            <FajlUploader onFajloviDodati={dodajFajlove} />

            {stavkeFajlova.length > 0 && (
                <ul className="space-y-2">
                    {stavkeFajlova.map(stavka => {
                        const problem = problemStavke(stavka) ?? stavka.greska;
                        const nevalidan = !!problem;
                        return (
                            <li
                                key={stavka.id}
                                className="flex items-center gap-3 rounded-pregrada border border-linija bg-list p-2.5"
                            >
                                <IkonicaFajla naziv={stavka.naziv} />
                                <div className="min-w-0 flex-1">
                                    <input
                                        type="text"
                                        aria-label="Naziv materijala"
                                        aria-invalid={nevalidan}
                                        value={stavka.naziv}
                                        onChange={e => azurirajNaziv(stavka.id, e.target.value)}
                                        className={`h-11 w-full rounded-polje bg-list px-3 font-bold ${
                                            nevalidan ? 'border-2 border-greska' : 'border border-linija-polja'
                                        }`}
                                    />
                                    <p className="mt-1 text-sitno text-tekst-2">
                                        {formatirajVelicinu(stavka.fajl.size)}
                                        {nevalidan && (
                                            <span className="font-bold text-greska"> · {problem}</span>
                                        )}
                                        {stavka.postojeci && (
                                            <>
                                                {' '}
                                                <a
                                                    href={`/materijal/${stavka.postojeci.materijal_id}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-block py-2 font-bold text-veza underline"
                                                >
                                                    Pogledaj postojeći
                                                </a>
                                            </>
                                        )}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label={`Ukloni fajl ${stavka.naziv}`}
                                    title="Ukloni fajl"
                                    onClick={() => ukloniFajl(stavka.id)}
                                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-greska"
                                >
                                    <FaTimes size={18} aria-hidden="true" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <label className="flex flex-col gap-1">
                <span className="text-sitno font-bold">Ili nalepi link ka Google Drive folderu</span>
                <input
                    type="url"
                    inputMode="url"
                    value={unosVeze}
                    onChange={(e) => { podesiUnosVeze(e.target.value); podesiGreskuVeze(null); }}
                    placeholder="https://drive.google.com/drive/folders/…"
                    aria-invalid={!!greskaVeze || (veza !== '' && !jeDriveVeza(veza))}
                    className={KLASE_POLJA}
                />
                {(greskaVeze || (veza !== '' && !jeDriveVeza(veza))) ? (
                    <span className="text-sitno font-bold text-greska">{greskaVeze ?? 'Link treba da počinje sa https://drive.google.com/'}</span>
                ) : (
                    <span className="text-sitno text-tekst-2">Folder treba da bude podeljen sa svima koji imaju link.</span>
                )}
            </label>

            {!verifikovan && (
                <p className="text-sitno text-tekst-2">
                    {ulogovanKorisnik ? 'Nalog nije potvrđen, pa materijal' : 'Nalog nije potreban. Materijal'} postaje javan kad ga administrator pregleda.
                </p>
            )}

            <div className="flex flex-col sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={() => podesiKorak(2)}
                    disabled={!sviFajloviValidni()}
                    className={GLAVNO_DUGME}
                >
                    {`Nastavi${stavkeFajlova.length > 0 ? ` (${stavkeFajlova.length})` : ''} →`}
                </button>
            </div>
        </>
    );

    // Korak 2: podaci o materijalu
    const sadrzajPodataka = (
        <>
            {/* Smer kartica */}
            <div className="space-y-3 rounded-pregrada border border-linija bg-list p-4">
                <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">Smer</span>
                    {!urediSmer && (
                        <button
                            type="button"
                            onClick={() => podesiUrediSmer(true)}
                            className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sitno font-bold text-veza hover:underline"
                        >
                            <FaEdit size={13} aria-hidden="true" /> Promeni
                        </button>
                    )}
                </div>

                {!urediSmer && aktivniSmer ? (
                    ponudjeniSmerovi.length > 1 ? (
                        <CustomSelect
                            klase="w-full"
                            opcije={ponudjeniSmerovi}
                            vrednost={aktivniSmer}
                            podesiSelektovaneOpcije={podesiAktivniSmer}
                            labela="Tvoji smerovi"
                            imeOpcije="naziv_smera"
                        />
                    ) : (
                        <div>
                            <p className="font-bold">{aktivniSmer.naziv_smera}</p>
                            <p className="mt-0.5 text-sitno text-tekst-2">
                                {aktivniSmer.departman} · {aktivniSmer.nivo_studija}
                            </p>
                        </div>
                    )
                ) : (
                    /* Edit kaskada */
                    <div className="space-y-3">
                        <CustomSelect
                            klase="w-full"
                            opcije={podaci.dostupniDepartmani || []}
                            vrednost={editDepartman}
                            podesiSelektovaneOpcije={podesiEditDepartman}
                            labela="Departman"
                            obaveznoPolje
                        />
                        <CustomSelect
                            klase="w-full"
                            opcije={podaci.dostupniNivoiStudija || []}
                            vrednost={editNivoStudija}
                            podesiSelektovaneOpcije={podesiEditNivoStudija}
                            labela="Nivo studija"
                            imeOpcije="nivo_studija"
                            obaveznoPolje
                        />
                        <CustomSelect
                            klase="w-full"
                            opcije={dostupniEditSmerovi}
                            vrednost={editSmer}
                            podesiSelektovaneOpcije={podesiEditSmer}
                            labela="Smer"
                            imeOpcije="naziv_smera"
                            zakljucana={!editDepartman || !editNivoStudija || ucitavaSmerove}
                            tooltipTekst="Izaberi departman i nivo studija!"
                            obaveznoPolje
                        />
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={primenIzaborSmera}
                                disabled={!editSmer}
                                className={GLAVNO_DUGME}
                            >
                                Primeni
                            </button>
                            {aktivniSmer && (
                                <button type="button" onClick={otkaziIzmenuSmera} className={SPOREDNO_DUGME}>
                                    Otkaži
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Godina + Predmet + Akademska godina */}
            <div className="grid gap-3 sm:grid-cols-2">
                <CustomSelect
                    klase="w-full min-w-0"
                    opcije={dostupneGodine}
                    vrednost={izabranaGodina}
                    podesiSelektovaneOpcije={podesiIzabranugodinu}
                    labela="Godina studija"
                    zakljucana={!aktivniSmer || urediSmer}
                    tooltipTekst="Izaberi smer!"
                    obaveznoPolje
                />
                <CustomSelect
                    klase="w-full min-w-0"
                    opcije={dostupneSkolskeGodine}
                    vrednost={izabranaSkolskaGodina}
                    podesiSelektovaneOpcije={podesiIzabranaSkolskaGodinu}
                    labela="Akademska godina"
                    obaveznoPolje
                />
                <CustomSelect
                    klase="w-full min-w-0 sm:col-span-2"
                    opcije={dostupniPredmeti}
                    vrednost={izabraniPredmet}
                    podesiSelektovaneOpcije={podesiIzabraniPredmet}
                    labela="Predmet"
                    zakljucana={!aktivniSmer || !izabranaGodina || ucitavaPredmete || urediSmer}
                    tooltipTekst="Izaberi godinu studija!"
                    obaveznoPolje={imaFajlova}
                />
            </div>

            {/* Tip + Podtip materijala */}
            <div role="group" aria-label="Tip materijala" className="space-y-2">
                <p className="text-sitno font-bold">
                    Tip materijala {verifikovan && imaFajlova ? '*' : <span className="font-normal text-tekst-2">(ako znaš)</span>}
                </p>
                <div className="flex flex-wrap gap-2">
                    {(podaci.dostupniTipoviMaterijala || []).map(tip => {
                        const izabran = izabraniTipMaterijala?.tip_materijala_id === tip.tip_materijala_id;
                        return (
                            <button
                                key={tip.tip_materijala_id}
                                type="button"
                                aria-pressed={izabran}
                                onClick={() => { if (!izabran) podesiIzabraniTipMaterijala(tip); }}
                                className={`h-11 cursor-pointer rounded-dugme border-2 border-tekst px-4 text-sitno font-bold ${
                                    izabran ? 'bg-tekst text-list' : 'hover:bg-list'
                                }`}
                            >
                                {tip.naziv}
                            </button>
                        );
                    })}
                </div>
            </div>

            <CustomSelect
                klase="w-full"
                opcije={dostupniPodtipovi}
                vrednost={izabraniPodTipMaterijala}
                podesiSelektovaneOpcije={podesiIzabraniPodTipMaterijala}
                labela="Podtip materijala"
                zakljucana={!izabraniTipMaterijala || ucitavaPodtipove}
                tooltipTekst="Izaberi tip materijala!"
                obaveznoPolje={verifikovan && imaFajlova}
            />

            {imaFajlova && !urediSmer && (
                <PostojeciMaterijali
                    predmetId={izabraniPredmet?.predmet_id}
                    skolskaGodina={izabranaSkolskaGodina?.naziv}
                    tipId={izabraniTipMaterijala?.tip_materijala_id}
                    podtipId={izabraniPodTipMaterijala?.podtip_materijala_id}
                />
            )}

            <p className="text-sitno text-tekst-2">{imaFajlova ? 'Izbor važi za sve fajlove koje šalješ.' : 'Uz link je dovoljan smer.'}</p>
            <p className="text-sitno text-tekst-2">
                Slanjem potvrđuješ da imaš pravo da deliš ove materijale (vidi <a className="font-bold underline" href="/pravila#materijali" target="_blank" rel="noopener noreferrer">pravila objavljivanja</a>).
            </p>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
                <button
                    type="button"
                    onClick={() => podesiKorak(1)}
                    disabled={uploading}
                    className={SPOREDNO_DUGME}
                >
                    Nazad
                </button>
                <button
                    type="button"
                    onClick={obradiObjavu}
                    disabled={!mozePodaci() || uploading}
                    aria-busy={uploading}
                    className={GLAVNO_DUGME}
                >
                    <IoCloudUpload size={18} aria-hidden="true" />
                    {uploading
                        ? (imaFajlova ? `Slanje ${uploadBrojac}/${stavkeFajlova.length}...` : 'Slanje...')
                        : verifikovan && imaFajlova
                            ? `Objavi ${stavkeFajlova.length} ${stavkeFajlova.length === 1 ? 'materijal' : 'materijala'}`
                            : 'Pošalji na odobrenje'
                    }
                </button>
            </div>
        </>
    );

    if (poslatoNaOdobrenje) {
        return (
            <div role="status" className="w-full space-y-4 sm:w-[35rem] sm:max-w-[calc(95vw-3.5rem)]">
                <h3 className="text-h2">Hvala, stiglo je!</h3>
                <p>Administrator će pregledati materijal i objaviti ga. Do tada ga ne vidi niko drugi.</p>
                {!ulogovanKorisnik ? (
                    <p>Ako napraviš nalog, javićemo ti mejlom kad bude objavljen, a sa potvrđenim nalogom objavljuješ odmah, bez čekanja.</p>
                ) : (
                    <p>
                        Javićemo ti mejlom kad bude objavljen.
                        {!verifikovan && <> Kad <Link href={`/korisnik/${ulogovanKorisnik.korisnik_id}`} className="font-bold underline">potvrdiš nalog</Link>, objavljuješ odmah, bez čekanja.</>}
                    </p>
                )}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                    {!ulogovanKorisnik && otvoriRegistraciju && (
                        <button type="button" onClick={otvoriRegistraciju} className={GLAVNO_DUGME}>Napravi nalog</button>
                    )}
                    <button type="button" onClick={() => { podesiPoslatoNaOdobrenje(false); podesiKorak(1); }} className={SPOREDNO_DUGME}>
                        Pošalji još nešto
                    </button>
                    <button type="button" onClick={() => podesiPrikazDialoga(false)} className={SPOREDNO_DUGME}>Zatvori</button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full space-y-3 sm:w-[35rem] sm:max-w-[calc(95vw-3.5rem)]">
            <p className={`rounded-pregrada px-4 py-3 font-bold text-white ${bojaDepartmana}`}>{putanja}</p>

            <div>
                {/* Koraci su jezičci registratora. */}
                <div className="flex items-end gap-1">
                    {koraci.map(({ broj, naziv, zakljucan }) => (
                        <button
                            key={broj}
                            type="button"
                            onClick={() => podesiKorak(broj)}
                            disabled={korak !== broj && zakljucan}
                            aria-current={korak === broj ? 'step' : undefined}
                            className={`h-13 min-w-0 max-w-55 flex-1 cursor-pointer rounded-t-pregrada px-2 font-naslov text-h3 font-extrabold disabled:cursor-not-allowed disabled:opacity-60 ${
                                korak === broj ? 'bg-glava text-tekst' : `text-white ${bojaDepartmana}`
                            }`}
                        >
                            {`${broj}. ${naziv}`}
                        </button>
                    ))}
                </div>
                <div className="space-y-4 rounded-b-ploca rounded-tr-ploca bg-glava p-3.5 sm:p-5">
                    {korak === 1 ? sadrzajFajlova : sadrzajPodataka}
                </div>
            </div>
        </div>
    );
}
