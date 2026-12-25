import { useEffect, useState } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import Navbar from "../Komponente/Alati/Navbar";
import Dialog from "../Komponente/Dialog";
import Komentari from "../Komponente/Komentari";
import DialogIzmenaMaterijala from "../Komponente/DialogIzmenaMaterijala";
import OcenaZvezdice from "../Komponente/Alati/OcenaZvezdice";
import PrijaviProblem from "../Komponente/Alati/PrijaviProblem";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";
import { koristiGlobalniKontekst } from "../Konteksti";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { objaviPromenuMaterijala } from "../PomocniAlati/dogadjajiMaterijala";
import { izgledDepartmana } from "../PomocniAlati/izgledDepartmana";
import { mozeUpravljatiMaterijalom, podeliMaterijal, preuzmiMaterijal, tipFajla } from "../PomocniAlati/akcijeMaterijala";
import { GLAVNO_DUGME, IVICNO_DUGME, SPOREDNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";
import { FaDownload, FaShareAlt } from "react-icons/fa";

const SLIKE = ['png', 'jpg', 'jpeg', 'webp'];

// Pregled koji pregledač ume sam: PDF i tekst u okviru, slike kao slike.
function Pregled({ materijal }) {
    const adresa = `/storage/${materijal.putanja_fajla}`;
    const tip = tipFajla(materijal.naziv);
    const uOkviru = tip === 'pdf' || tip === 'txt';

    return (
        <div className="overflow-hidden rounded-ploca bg-staklo">
            {SLIKE.includes(tip) ? (
                <img src={adresa} alt={materijal.naziv} className="mx-auto block max-h-[900px] w-full object-contain" />
            ) : uOkviru ? (
                <iframe src={adresa} title={`Pregled: ${materijal.naziv}`} className="block h-[60vh] w-full border-0 bg-white lg:h-[900px]" />
            ) : (
                <div className="flex flex-col items-center gap-3 px-5 py-16 text-center">
                    <span className="rounded-polje border-3 border-tekst px-5 py-3 font-naslov text-h2 font-extrabold uppercase">{tip ?? 'fajl'}</span>
                    <p className="font-bold">Za ovaj format nema pregleda.</p>
                    <p className="text-tekst-2">Preuzmite fajl da ga otvorite.</p>
                </div>
            )}
            {(uOkviru || SLIKE.includes(tip)) && (
                <div className="border-t border-linija px-3">
                    <a href={adresa} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center font-bold underline">
                        Otvori u novoj kartici
                    </a>
                </div>
            )}
        </div>
    );
}

function Podatak({ naziv, children }) {
    return (
        <div className="flex justify-between gap-4 border-t border-linija py-2">
            <dt className="text-tekst-2">{naziv}</dt>
            <dd className="min-w-0 text-right font-bold [overflow-wrap:anywhere]">{children}</dd>
        </div>
    );
}

export default function StranicaMaterijala({ materijal, tipoviMaterijala }) {
    const { ulogovanKorisnik } = usePage().props;
    const { podesiPodatke } = koristiGlobalniKontekst();

    const [dialogPrijave, podesiDialogPrijave] = useState(false);
    const [dialogIzmene, podesiDialogIzmene] = useState(false);
    const [dialogBrisanja, podesiDialogBrisanja] = useState(false);
    const [brise, podesiBrise] = useState(false);
    const [ocena, podesiOcenu] = useState({
        prosecna_ocena: materijal.prosecna_ocena,
        broj_ocena: materijal.broj_ocena,
        moja_ocena: materijal.moja_ocena,
    });

    // Dijalog izmene čita tipove materijala iz globalnog konteksta.
    useEffect(() => {
        podesiPodatke((prethodni) => ({ ...prethodni, dostupniTipoviMaterijala: tipoviMaterijala }));
    }, [tipoviMaterijala]);

    const izgled = izgledDepartmana(materijal.departman);
    const upravlja = mozeUpravljatiMaterijalom(ulogovanKorisnik, materijal);
    const adresaPredmeta = `/smerovi/${materijal.smer.smer_id}?predmet=${materijal.predmet_id}`;

    const oceni = async (vrednost) => {
        try {
            podesiOcenu(await ServisMaterijala.oceniMaterijal(materijal.materijal_id, vrednost));
            prikaziToastNotifikaciju("Ocena zabeležena", TipToastNotifikacije.Uspesno);
        } catch (_) {}
    };

    const obrisi = async () => {
        if (!ulogovanKorisnik?.status_verifikacije?.verifikovan) {
            prikaziToastNotifikaciju("Korisnik mora biti verifikovan da bi izvršio ovu akciju", TipToastNotifikacije.Info);
            return;
        }
        podesiBrise(true);
        try {
            await ServisMaterijala.obrisiMaterijal(materijal.materijal_id);
            objaviPromenuMaterijala();
            router.visit(adresaPredmeta, { replace: true });
        } finally {
            podesiBrise(false);
        }
    };

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1440px] flex-col gap-3 px-3 pt-3 pb-10 text-tekst sm:gap-5 sm:px-6 sm:pt-6">
                    <div className={`${izgled.pozadina} rounded-pregrada px-4 pt-1 pb-3.5 text-white sm:rounded-ploca sm:px-6 sm:pt-2 sm:pb-5`}>
                        <nav aria-label="Putanja" className="flex flex-wrap items-center gap-x-1.5 text-sitno">
                            <Link href="/" className="flex min-h-11 items-center font-bold underline">Početna</Link>
                            <span>/</span>
                            <Link href={adresaPredmeta} className="flex min-h-11 items-center font-bold underline">{materijal.predmet}</Link>
                            <span>/ {materijal.skolska_godina}</span>
                        </nav>
                        <h1 className="text-h2 [overflow-wrap:anywhere] sm:text-h1">{materijal.naziv}</h1>
                    </div>

                    <div className="flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-start">
                        <div className="min-w-0 flex-1">
                            <Pregled materijal={materijal} />
                        </div>

                        <aside aria-label="O materijalu" className="flex min-w-0 flex-col gap-3 sm:gap-5 lg:w-96 lg:shrink-0">
                            <section aria-label="Podaci o materijalu" className={`${izgled.ivica} flex flex-col gap-3 rounded-t-kartica rounded-b-ploca border-t-8 bg-staklo p-4`}>
                                <div className="flex flex-wrap gap-2">
                                    <button type="button" onClick={() => preuzmiMaterijal(materijal)} className={`${GLAVNO_DUGME} flex-1`}>
                                        <FaDownload aria-hidden="true" /> Preuzmi
                                    </button>
                                    <button type="button" onClick={() => podeliMaterijal(materijal)} className={`${SPOREDNO_DUGME} flex items-center gap-2`}>
                                        <FaShareAlt aria-hidden="true" /> Podeli
                                    </button>
                                </div>

                                <div>
                                    <OcenaZvezdice
                                        prosek={ocena.prosecna_ocena}
                                        broj={ocena.broj_ocena}
                                        moja={ocena.moja_ocena}
                                        mozeOceniti={!!ulogovanKorisnik}
                                        naOceni={oceni}
                                        velicina={28}
                                    />
                                    {!ulogovanKorisnik && <p className="text-sitno text-tekst-2">Prijavite se da biste ocenili materijal.</p>}
                                </div>

                                <dl className="text-sitno">
                                    <Podatak naziv="Departman">{materijal.departman}</Podatak>
                                    <Podatak naziv="Smer">{materijal.smer.naziv_smera}</Podatak>
                                    <Podatak naziv="Predmet"><Link href={adresaPredmeta} className="underline">{materijal.predmet}</Link></Podatak>
                                    <Podatak naziv="Tip">{[materijal.tip, materijal.podtip].filter(Boolean).join(' / ')}</Podatak>
                                    <Podatak naziv="Školska godina">{materijal.skolska_godina}</Podatak>
                                    <Podatak naziv="Objavljeno">{materijal.datum_dodavanja}</Podatak>
                                    {upravlja && <Podatak naziv="Objavio">{materijal.korisnik}</Podatak>}
                                </dl>

                                {upravlja && (
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => podesiDialogIzmene(true)} className={IVICNO_DUGME}>Izmeni</button>
                                        <button type="button" onClick={() => podesiDialogBrisanja(true)} className={`${IVICNO_DUGME} border-greska text-greska`}>Obriši</button>
                                    </div>
                                )}
                                <button type="button" onClick={() => podesiDialogPrijave(true)} className={`${TEKST_DUGME} self-start`}>
                                    Prijavi problem
                                </button>
                            </section>

                            <Komentari key={materijal.materijal_id} materijalId={materijal.materijal_id} ivica={izgled.ivica} />
                        </aside>
                    </div>
                </main>
            </div>

            <Dialog
                naslov="Prijava materijala"
                sadrzaj={<PrijaviProblem podesiPrikazDialoga={podesiDialogPrijave} materijalId={materijal.materijal_id} />}
                prikaziDialog={dialogPrijave}
                podesiPrikaziDialog={podesiDialogPrijave}
            />
            <Dialog
                naslov="Brisanje materijala"
                sadrzaj={
                    <div className="flex flex-col gap-4">
                        <p>Da li ste sigurni da želite da obrišete materijal <span className="font-bold [overflow-wrap:anywhere]">{materijal.naziv}</span> ?</p>
                        <button type="button" onClick={obrisi} disabled={brise} className={`${GLAVNO_DUGME} self-end`}>
                            {brise ? 'Brisanje...' : 'Obriši materijal'}
                        </button>
                    </div>
                }
                prikaziDialog={dialogBrisanja}
                podesiPrikaziDialog={podesiDialogBrisanja}
            />
            <Dialog
                naslov={"Izmena materijala: " + materijal.naziv}
                sirina="w-[95vw] sm:w-[512px]"
                sadrzaj={<DialogIzmenaMaterijala materijal={materijal} podesiPrikazDialoga={podesiDialogIzmene} />}
                prikaziDialog={dialogIzmene}
                podesiPrikaziDialog={podesiDialogIzmene}
            />
        </div>
    );
}
