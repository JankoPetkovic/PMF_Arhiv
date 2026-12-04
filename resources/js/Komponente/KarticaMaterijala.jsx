import { FaDownload } from "react-icons/fa6";
import { Tooltip } from '@mui/material';
import OcenaZvezdice from "./Alati/OcenaZvezdice";
import { useState } from "react";
import { FaRegUserCircle, FaRegComment, FaShareAlt, FaFileAlt } from "react-icons/fa";
import skracenicaNivoaStudija from '../PomocniAlati/skracenicaNivoaStudija';
import {prikaziToastNotifikaciju} from'../PomocniAlati/ToastNotifikacijaServis';
import TipToastNotifikacije from'../PomocniAlati/TipToastNotifikacije';
import { Link, usePage } from "@inertiajs/react";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";
import { izgledDepartmana } from "../PomocniAlati/izgledDepartmana";
import { adresaStranice, ikonicaFajla, mozeUpravljatiMaterijalom, podeliMaterijal, preuzmiMaterijal } from "../PomocniAlati/akcijeMaterijala";

// Cela kartica vodi na stranicu materijala: link naslova se rasteže preko nje,
// a dugmad i zvezdice stoje iznad (relative z-10).
export default function KarticaMaterijala({materijal}){

    const { ulogovanKorisnik } = usePage().props;

    // Ocene
    const [prosecnaOcena, podesiProsecnuOcenu] = useState(materijal.prosecna_ocena ?? 0);
    const [brojOcena, podesiBrojOcena] = useState(materijal.broj_ocena ?? 0);
    const [mojaOcena, podesiMojuOcenu] = useState(materijal.moja_ocena ?? null);

    const klaseDugmeta = "flex h-11 w-11 cursor-pointer items-center justify-center rounded-polje hover:bg-linija";

    const oceniMaterijal = async (vrednost) => {
        if (!ulogovanKorisnik) {
            prikaziToastNotifikaciju("Morate biti prijavljeni da biste ocenili", TipToastNotifikacije.Info);
            return;
        }
        try {
            const rez = await ServisMaterijala.oceniMaterijal(materijal.materijal_id, vrednost);
            podesiProsecnuOcenu(rez.prosecna_ocena);
            podesiBrojOcena(rez.broj_ocena);
            podesiMojuOcenu(rez.moja_ocena);
            prikaziToastNotifikaciju("Ocena zabeležena", TipToastNotifikacije.Uspesno);
        } catch (_) {}
    };

    const visiPristup = mozeUpravljatiMaterijalom(ulogovanKorisnik, materijal);
    const ikonica = ikonicaFajla(materijal.naziv);
    const brojKomentara = materijal.broj_komentara ?? 0;
    const putanja = [skracenicaNivoaStudija(materijal.nivo_studija), materijal.smer.naziv_smera, materijal.predmet, materijal.skolska_godina].join(' / ');

    // Na telefonu: ikonica levo, tekst desno. Od `sm` naviše: sve u koloni.
    return(
        <article className={`${izgledDepartmana(materijal.departman).ivica} relative flex h-full min-w-0 flex-col gap-2 rounded-t-kartica rounded-b-pregrada border-t-8 bg-staklo px-3 pt-2.5 pb-1 text-tekst shadow-kartica transition-shadow hover:shadow-padajuci sm:border-t-[10px] sm:px-3.5 sm:pt-3.5 sm:text-center`}>
            <div className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-3 gap-y-1 sm:grid-cols-1 sm:grid-rows-[auto_auto_1fr_auto] sm:justify-items-center sm:gap-y-2.5">
                <p className="col-start-2 row-start-2 text-[13px] leading-snug text-tekst-2 [overflow-wrap:anywhere] sm:col-start-1 sm:row-start-1 sm:font-bold sm:text-tekst">
                    {putanja}
                </p>

                <div aria-hidden="true" className="col-start-1 row-span-3 row-start-1 sm:row-span-1 sm:row-start-2">
                    {ikonica
                        ? <img src={`/file-icons/${ikonica}.svg`} alt="" className="h-14 w-11 object-contain sm:h-18 sm:w-14" />
                        : <FaFileAlt className="h-14 w-11 text-tekst-2 sm:h-18 sm:w-14" />}
                </div>

                <Link href={adresaStranice(materijal)} title={materijal.naziv}
                    className="col-start-2 row-start-1 self-start font-bold leading-snug after:absolute after:inset-0 hover:underline sm:col-start-1 sm:row-start-3 sm:font-normal">
                    <span className="line-clamp-2 [overflow-wrap:anywhere]">{materijal.naziv}</span>
                </Link>

                <div className="relative z-10 col-start-2 row-start-3 w-fit sm:col-start-1 sm:row-start-4">
                    <OcenaZvezdice
                        prosek={prosecnaOcena}
                        broj={brojOcena}
                        moja={mojaOcena}
                        mozeOceniti={!!ulogovanKorisnik}
                        naOceni={oceniMaterijal}
                    />
                </div>
            </div>

            <div className="flex items-center gap-2 border-t border-linija sm:flex-col sm:gap-1 sm:border-t-0">
                {/* Preuzmi, podeli, komentari */}
                <div className="relative z-10 order-2 flex sm:order-1">
                    <Tooltip title="Preuzmi">
                        <button type="button" aria-label="Preuzmi" onClick={() => preuzmiMaterijal(materijal)} className={`${klaseDugmeta} text-uspeh`}>
                            <FaDownload size={22} aria-hidden="true"/>
                        </button>
                    </Tooltip>

                    <Tooltip title="Podeli">
                        <button type="button" aria-label="Podeli" onClick={() => podeliMaterijal(materijal)} className={`${klaseDugmeta} text-veza`}>
                            <FaShareAlt size={22} aria-hidden="true"/>
                        </button>
                    </Tooltip>

                    <Tooltip title="Komentari">
                        <Link href={`${adresaStranice(materijal)}#komentari`} aria-label={`Komentari (${brojKomentara})`}
                            className="flex h-11 min-w-11 items-center justify-center gap-1 rounded-polje px-1.5 text-sitno font-bold text-tekst-2 hover:bg-linija">
                            <FaRegComment size={20} aria-hidden="true"/>
                            {brojKomentara}
                        </Link>
                    </Tooltip>
                </div>

                <div className={`order-1 flex min-w-0 flex-1 items-center gap-2 text-[13px] text-tekst-2 sm:order-2 sm:min-h-6 sm:w-full sm:font-bold sm:text-tekst ${visiPristup ? 'sm:justify-between' : 'sm:justify-center'}`}>
                    {visiPristup && (
                        <Tooltip title={materijal.korisnik}>
                            <span tabIndex={0} aria-label={`Autor: ${materijal.korisnik}`} className="relative z-10">
                                <FaRegUserCircle size={18} aria-hidden="true"/>
                            </span>
                        </Tooltip>
                    )}
                    <span>{materijal.datum_dodavanja}</span>
                </div>
            </div>
        </article>
    )
}
