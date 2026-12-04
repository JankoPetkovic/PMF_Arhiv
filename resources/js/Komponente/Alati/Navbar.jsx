import { useEffect, useState } from "react";
import Logo from "./Logo";
import BurgerMenu from "./BurgerMenu";
import Departmani from "../Departmani";
import { useTema } from "../../PomocniAlati/Hooks/useTema";
import { FaRegUserCircle } from "react-icons/fa";
import { MdLogout, MdContrast } from "react-icons/md";
import Dialog from "../Dialog";
import ObjavaMaterijala from "../../Stranice/ObjavaMaterijala";
import { FaUpload, FaGoogleDrive, FaBullhorn, FaUsersCog } from "react-icons/fa";
import { Tooltip } from "@mui/material";
import { BiSupport } from "react-icons/bi";
import VerifikacijaDialog from "../VerifikacijaDialog"
import PrijaviProblem from "./PrijaviProblem";
import PrijaviSe from "../PrijaviSe";
import ZaboravljenaSifra from "../ZaboravljenaSifra";
import { router, usePage } from '@inertiajs/react';
import Registracija from "../../Stranice/Registracija";
import { prikaziToastNotifikaciju } from "../../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../../PomocniAlati/TipToastNotifikacije";


export default function Navbar({ smerovi })
{
    const { tema, promeniTemu } = useTema();
    const [prikaziDialogDodavanja, podesiPrikazDialogaDodavanja] = useState(false);
    const [prikazDialogaVerifikacije, podesiPrikazDialogaVerifikacije] = useState(false);
    const [prikazDialogaPodrske, podesiPrikazDialogaPodrske] = useState(false);
    const [prikazDialogaPrijave, podesiPrikazDialogaPrijave] = useState(false);
    const [prikazDialogaRegistracije, podesiPrikazDialogaRegistracije] = useState(false);
    const [ekranPrijave, podesiEkranPrijave] = useState('prijava'); // 'prijava' | 'reset-sifre'
    const { ulogovanKorisnik, prikaziParlament, departmaniZaglavlja } = usePage().props;
    // Početna prosleđuje `smerovi`; ostale stranice koriste deljeni prop.
    const departmani = smerovi ?? departmaniZaglavlja;
    const { url } = usePage();
    const naKorisnickojStranici = /^\/korisnik\/\d+$/.test(url);

    const obradiKlikProfila = () => {
        if(ulogovanKorisnik){
            router.visit("/korisnik/" + ulogovanKorisnik.korisnik_id)
        } else {
            podesiPrikazDialogaPrijave(true)
        }
    }

    const odjaviKorisnika = async() => {
        try {
            await axios.post("/odjava", {}, { withCredentials: true });
            prikaziToastNotifikaciju("Uspešno ste se odjavili", TipToastNotifikacije.Uspesno);
            router.visit("/");
        } catch (error) {
            console.error(error);
            prikaziToastNotifikaciju("Greška pri odjavi", TipToastNotifikacije.Greska);
        }
    }

    const otvoriRegistraciju = () => {
        podesiPrikazDialogaPrijave(false);
        podesiPrikazDialogaRegistracije(true);
    };

    const otvoriResetSifre = () => {
        podesiEkranPrijave('reset-sifre');
    };

    const vratiNaPrijavu = () => {
        podesiEkranPrijave('prijava');
    };

    const zatvoriDialogPrijave = (vrednost) => {
        podesiPrikazDialogaPrijave(vrednost);
        if (!vrednost) podesiEkranPrijave('prijava');
    };

    const verifikovan = ulogovanKorisnik?.status_verifikacije?.verifikovan;
    const jeAdmin = ulogovanKorisnik?.uloga === 'Admin';

    // Redosled je redosled na ekranu. `uMeniju` na telefonu ide u meni.
    const radnje = [
        ulogovanKorisnik && {
            natpis: verifikovan ? 'Objavi materijal' : 'Verifikacija potrebna',
            Ikonica: FaUpload,
            boja: verifikovan ? 'bg-akcija-objavi' : 'bg-akcija-tema',
            klik: verifikovan
                ? () => podesiPrikazDialogaDodavanja(true)
                : () => prikaziToastNotifikaciju("Za objavu materijala je potrebana verifikacija. Posetite Vaš profil.", TipToastNotifikacije.Info),
        },
        jeAdmin && {
            natpis: 'Drive import',
            Ikonica: FaGoogleDrive,
            boja: 'bg-akcija-drive',
            klik: () => router.visit('/admin/import-drive'),
            uMeniju: true,
        },
        jeAdmin && {
            natpis: 'Administracija korisnika',
            Ikonica: FaUsersCog,
            boja: 'bg-akcija-korisnici',
            klik: () => router.visit('/admin/korisnici'),
            uMeniju: true,
        },
        prikaziParlament && {
            natpis: 'Objave parlamenta',
            Ikonica: FaBullhorn,
            boja: 'bg-parlament',
            klik: () => router.visit('/parlament'),
            uMeniju: true,
        },
        {
            natpis: 'Podrška',
            Ikonica: BiSupport,
            boja: 'bg-akcija-pomoc',
            klik: () => podesiPrikazDialogaPodrske(true),
        },
        !naKorisnickojStranici && {
            natpis: ulogovanKorisnik ? 'Korisnički profil' : 'Prijavi se',
            Ikonica: FaRegUserCircle,
            boja: 'bg-akcija-profil',
            klik: obradiKlikProfila,
        },
        naKorisnickojStranici && ulogovanKorisnik && {
            natpis: 'Odjavi se',
            Ikonica: MdLogout,
            boja: 'bg-akcija-profil',
            klik: odjaviKorisnika,
        },
        {
            natpis: tema === 'tamna' ? 'Uključi svetlu temu' : 'Uključi tamnu temu',
            Ikonica: MdContrast,
            boja: 'bg-akcija-tema',
            klik: promeniTemu,
        },
    ].filter(Boolean);

    const stavkeMenija = radnje.filter((radnja) => radnja.uMeniju);

    return(
        <header className="relative z-40 flex flex-wrap items-stretch gap-x-4 bg-glava px-2.5 md:px-6">
            <div className="flex w-23 flex-none items-center py-2">
                <Logo/>
            </div>

            {departmani && (
                <Departmani
                    smerovi={departmani}
                    className="order-last -mx-2.5 grid w-[calc(100%+1.25rem)] grid-cols-3 gap-1 border-t border-linija px-2 pt-2 md:order-none md:mx-0 md:flex md:w-auto md:min-w-0 md:flex-[999_1_720px] md:flex-wrap md:items-end md:self-end md:border-t-0 md:p-0"
                />
            )}

            <div role="group" aria-label="Radnje" className="ml-auto flex items-end gap-1 self-end">
                {radnje.map(({ natpis, Ikonica, boja, klik, uMeniju }) => (
                    <Tooltip key={natpis} title={natpis} arrow>
                        <button
                            type="button"
                            aria-label={natpis}
                            onClick={klik}
                            className={`${uMeniju ? 'hidden md:flex' : 'flex'} ${boja} h-11 w-11 cursor-pointer items-center justify-center rounded-t-polje text-white transition-[filter] hover:brightness-115`}
                        >
                            <Ikonica size={20} aria-hidden="true"/>
                        </button>
                    </Tooltip>
                ))}
                {stavkeMenija.length > 0 && <BurgerMenu stavke={stavkeMenija}/>}
            </div>

            <Dialog naslov={'Objavi materijal'} prikaziDialog={prikaziDialogDodavanja} podesiPrikaziDialog={podesiPrikazDialogaDodavanja} sadrzaj={<ObjavaMaterijala podesiPrikazDialoga={podesiPrikazDialogaDodavanja}/>}/>
            <Dialog naslov={'Verifikacija'} prikaziDialog={prikazDialogaVerifikacije} podesiPrikaziDialog={podesiPrikazDialogaVerifikacije} sadrzaj={<VerifikacijaDialog podesiPrikazDialoga={podesiPrikazDialogaVerifikacije}/>}/>
            <Dialog naslov={'Podrška'} prikaziDialog={prikazDialogaPodrske} podesiPrikaziDialog={podesiPrikazDialogaPodrske} sadrzaj={<PrijaviProblem podesiPrikazDialoga={podesiPrikazDialogaPodrske}/>}/>
            <Dialog
                naslov={ekranPrijave === 'reset-sifre' ? 'Zaboravljena šifra' : 'Prijavi se'}
                prikaziDialog={prikazDialogaPrijave}
                podesiPrikaziDialog={zatvoriDialogPrijave}
                sadrzaj={
                    ekranPrijave === 'reset-sifre'
                        ? <ZaboravljenaSifra nazad={vratiNaPrijavu} podesiPrikaziDialog={zatvoriDialogPrijave} />
                        : <PrijaviSe
                            prikaziDialog={prikazDialogaPrijave}
                            podesiPrikaziDialog={zatvoriDialogPrijave}
                            otvoriRegistraciju={otvoriRegistraciju}
                            otvoriResetSifre={otvoriResetSifre}
                          />
                }
            />
            <Dialog naslov="Registracija" prikaziDialog={prikazDialogaRegistracije} podesiPrikaziDialog={podesiPrikazDialogaRegistracije} sadrzaj={<Registracija podesiPrikaziDialog={podesiPrikazDialogaRegistracije}/>}/>
        </header>
    )
}