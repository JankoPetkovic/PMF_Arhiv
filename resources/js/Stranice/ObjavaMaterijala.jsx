import CustomSelect from "../Komponente/Alati/CustomSelect";
import FajlUploader from "../Komponente/Alati/FajlUploader";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";
import ServisSmerova from "../PomocniAlati/Servisi/ServisSmerova";
import { koristiGlobalniKontekst } from "../Konteksti";
import { useMetapodaciMaterijala } from "../PomocniAlati/Hooks/useMetapodaciMaterijala";
import { objaviPromenuMaterijala } from "../PomocniAlati/dogadjajiMaterijala";
import { useState, useEffect } from "react";
import { FaTimes, FaEdit } from "react-icons/fa";
import { IoCloudUpload } from "react-icons/io5";
import { izgledDepartmana } from "../PomocniAlati/izgledDepartmana";
import { GLAVNO_DUGME, SPOREDNO_DUGME } from "../PomocniAlati/klaseFormi";
import { router, usePage } from "@inertiajs/react";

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

export default function ObjavaMaterijala({ podesiPrikazDialoga }) {
    const { ulogovanKorisnik } = usePage().props;
    const { podaci } = koristiGlobalniKontekst();

    const korisnikSmerovi = ulogovanKorisnik?.smerovi_korisnika ?? [];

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
            prev.map(s => s.id === id ? { ...s, naziv: noviNaziv } : s)
        );

    // ── Smer (pre-fill iz profila korisnika) ─────────────────────
    const [aktivniSmer, podesiAktivniSmer] = useState(
        korisnikSmerovi.length > 0 ? korisnikSmerovi[0] : null
    );
    // Ako korisnik nema smer u profilu, odmah otvori editovanje
    const [urediSmer, podesiUrediSmer] = useState(korisnikSmerovi.length === 0);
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
    } = useMetapodaciMaterijala(aktivniSmer);

    // ── Upload ───────────────────────────────────────────────────
    const [uploading, podesiUploading] = useState(false);
    const [uploadBrojac, podesiUploadBrojac] = useState(0);

    // Kada se promeni smer — postavi godinu iz profila korisnika (hook resetuje predmete)
    useEffect(() => {
        if (!aktivniSmer) { podesiIzabranugodinu(null); return; }
        const maxGodina = aktivniSmer.nivo_studija_id === 2 ? 2 : 3;
        const godinaVrednost = Math.min(ulogovanKorisnik?.godina ?? 1, maxGodina);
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

    const sviFajloviValidni = () =>
        stavkeFajlova.length > 0 &&
        stavkeFajlova.every(s => !imaNedozvoljeneKaraktere(s.naziv));

    const mozePodaci = () =>
        !urediSmer && aktivniSmer && izabranaGodina && izabraniPredmet &&
        izabraniTipMaterijala && izabraniPodTipMaterijala && izabranaSkolskaGodina;

    const obradiObjavu = async () => {
        if (!mozePodaci() || !sviFajloviValidni() || uploading) return;
        podesiUploading(true);

        let uspesnih = 0;
        for (let i = 0; i < stavkeFajlova.length; i++) {
            podesiUploadBrojac(i + 1);
            const stavka = stavkeFajlova[i];

            const fajlZaUpload = stavka.naziv !== stavka.fajl.name
                ? new File([stavka.fajl], stavka.naziv, {
                    type: stavka.fajl.type,
                    lastModified: stavka.fajl.lastModified,
                  })
                : stavka.fajl;

            const podaciForme = new FormData();
            podaciForme.append('departman', JSON.stringify({ naziv: aktivniSmer.departman }));
            podaciForme.append('nivoStudija', JSON.stringify({
                nivo_studija_id: aktivniSmer.nivo_studija_id,
                nivo_studija: aktivniSmer.nivo_studija,
            }));
            podaciForme.append('smer', JSON.stringify({
                smer_id: aktivniSmer.smer_id,
                naziv_smera: aktivniSmer.naziv_smera,
            }));
            podaciForme.append('godina', JSON.stringify(izabranaGodina));
            podaciForme.append('predmet', JSON.stringify(izabraniPredmet));
            podaciForme.append('tipMaterijala', JSON.stringify(izabraniTipMaterijala));
            podaciForme.append('podtipMaterijala', JSON.stringify(izabraniPodTipMaterijala));
            podaciForme.append('akademskaGodina', izabranaSkolskaGodina.naziv);
            podaciForme.append('korisnickiMejl', ulogovanKorisnik.korisnicki_email);
            podaciForme.append('fajl', fajlZaUpload);

            try {
                const ok = await ServisMaterijala.sacuvajMaterijal(podaciForme);
                if (ok) uspesnih++;
            } catch (_) {}
        }

        if (uspesnih > 0) {
            prikaziToastNotifikaciju(
                uspesnih === 1
                    ? 'Materijal je uspešno objavljen'
                    : `${uspesnih} materijala su uspešno objavljena`,
                TipToastNotifikacije.Uspesno
            );
        }

        if (uspesnih > 0) {
            objaviPromenuMaterijala();
        }

        router.reload();
        podesiPrikazDialoga(false);
    };

    // ── Prikaz ───────────────────────────────────────────────────
    const bojaDepartmana = izgledDepartmana(aktivniSmer?.departman).pozadina;
    const putanja = [
        aktivniSmer?.departman,
        aktivniSmer?.naziv_smera,
        izabraniPredmet?.naziv,
        izabraniPredmet && izabranaSkolskaGodina?.naziv,
    ].filter(Boolean).join(' / ') || 'Predmet još nije izabran';

    const koraci = [
        { broj: 1, naziv: 'Fajlovi', zakljucan: uploading },
        { broj: 2, naziv: 'Predmet', zakljucan: !sviFajloviValidni() },
    ];

    // Korak 1: izbor fajlova
    const sadrzajFajlova = (
        <>
            <FajlUploader onFajloviDodati={dodajFajlove} />

            {stavkeFajlova.length > 0 && (
                <ul className="space-y-2">
                    {stavkeFajlova.map(stavka => {
                        const nevalidan = imaNedozvoljeneKaraktere(stavka.naziv);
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
                                            <span className="font-bold text-greska"> · Naziv sadrži nedozvoljene karaktere</span>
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
                    korisnikSmerovi.length > 1 ? (
                        <CustomSelect
                            klase="w-full"
                            opcije={korisnikSmerovi}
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
                    obaveznoPolje
                />
            </div>

            {/* Tip + Podtip materijala */}
            <div role="group" aria-label="Tip materijala" className="space-y-2">
                <p className="text-sitno font-bold">Tip materijala *</p>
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
                obaveznoPolje
            />

            <p className="text-sitno text-tekst-2">Izbor važi za sve fajlove u ovoj objavi.</p>
            <p className="text-sitno text-tekst-2">
                Objavom potvrđujete da imate pravo da delite ove fajlove (vidi <a className="font-bold underline" href="/pravila#materijali" target="_blank" rel="noopener noreferrer">pravila objavljivanja</a>).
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
                        ? `Učitavanje ${uploadBrojac}/${stavkeFajlova.length}...`
                        : `Objavi ${stavkeFajlova.length} ${stavkeFajlova.length === 1 ? 'materijal' : 'materijala'}`
                    }
                </button>
            </div>
        </>
    );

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
