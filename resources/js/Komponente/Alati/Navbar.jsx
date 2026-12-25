import { useEffect, useState } from "react";
import Logo from "./Logo";
import BurgerMenu from "./BurgerMenu";
import Departmani from "../Departmani";
import { useTema } from "../../PomocniAlati/Hooks/useTema";
import { FaRegUserCircle } from "react-icons/fa";
import { MdLogout, MdContrast } from "react-icons/md";
import Dialog from "../Dialog";
import ObjavaMaterijala from "../../Stranice/ObjavaMaterijala";
import { FaUpload, FaInbox, FaClone, FaGoogleDrive, FaUsersCog, FaHeart, FaChartBar, FaCalendarAlt } from "react-icons/fa";
import { BiSupport } from "react-icons/bi";
import VerifikacijaDialog from "../VerifikacijaDialog"
import PrijaviProblem from "./PrijaviProblem";
import PrijaviSe from "../PrijaviSe";
import ZaboravljenaSifra from "../ZaboravljenaSifra";
import { router, usePage } from '@inertiajs/react';
import Registracija from "../../Stranice/Registracija";
import { prikaziToastNotifikaciju } from "../../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../../PomocniAlati/TipToastNotifikacije";
import { koristiGlobalniKontekst } from "../../Konteksti";
import { pretplatiSeNaSlanje } from "../../PomocniAlati/slanjeMaterijala";


export default function Navbar({ smerovi })
{
    const { tema, promeniTemu } = useTema();
    const [prikaziDialogDodavanja, podesiPrikazDialogaDodavanja] = useState(false);
    const [prikazDialogaVerifikacije, podesiPrikazDialogaVerifikacije] = useState(false);
    const [prikazDialogaPodrske, podesiPrikazDialogaPodrske] = useState(false);
    const [prikazDialogaPrijave, podesiPrikazDialogaPrijave] = useState(false);
    const [prikazDialogaRegistracije, podesiPrikazDialogaRegistracije] = useState(false);
    const [ekranPrijave, podesiEkranPrijave] = useState('prijava'); // 'prijava' | 'reset-sifre'
    const { ulogovanKorisnik, donacijeUkljucene, departmaniZaglavlja, brojZahteva, brojPoslatihMaterijala } = usePage().props;
    // Početna prosleđuje `smerovi`; ostale stranice koriste deljeni prop.
    const departmani = smerovi ?? departmaniZaglavlja;
    const { url } = usePage();
    const naKorisnickojStranici = /^\/korisnik\/\d+$/.test(url);

    // Smer i predmet sa otvorene stranice unapred se upisuju u formu.
    const { mestoSlanja } = koristiGlobalniKontekst().podaci;
    const [pocetnoSlanje, podesiPocetnoSlanje] = useState({});
    const otvoriSlanje = (dodatno = {}) => {
        podesiPocetnoSlanje({ ...mestoSlanja, ...dodatno });
        podesiPrikazDialogaDodavanja(true);
    };
    useEffect(() => pretplatiSeNaSlanje(otvoriSlanje), [mestoSlanja]); // eslint-disable-line react-hooks/exhaustive-deps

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

    // Sve radnje su u hamburger meniju, ovim redom.
    const radnje = [
        {
            // Bez verifikovanog naloga materijal ide na odobrenje administratoru.
            natpis: verifikovan ? 'Objavi materijal' : 'Pošalji materijal',
            Ikonica: FaUpload,
            boja: 'bg-akcija-objavi',
            klik: () => otvoriSlanje(),
        },
        jeAdmin && {
            natpis: 'Materijali na čekanju',
            Ikonica: FaInbox,
            boja: 'bg-akcija-objavi',
            oznaka: brojPoslatihMaterijala || null,
            opisOznake: 'na čekanju',
            klik: () => router.visit('/admin/materijali'),
        },
        jeAdmin && {
            natpis: 'Duplikati',
            Ikonica: FaClone,
            boja: 'bg-akcija-objavi',
            klik: () => router.visit('/admin/duplikati'),
        },
        jeAdmin && {
            natpis: 'Drive import',
            Ikonica: FaGoogleDrive,
            boja: 'bg-akcija-drive',
            klik: () => router.visit('/admin/import-drive'),
        },
        jeAdmin && {
            natpis: 'Administracija korisnika',
            Ikonica: FaUsersCog,
            boja: 'bg-akcija-korisnici',
            // Zahtevi koji čekaju admina: ručna verifikacija i reset šifre
            oznaka: brojZahteva || null,
            opisOznake: 'zahteva na čekanju',
            klik: () => router.visit('/admin/korisnici'),
        },
        jeAdmin && {
            natpis: 'Analitika',
            Ikonica: FaChartBar,
            boja: 'bg-akcija-analitika',
            klik: () => router.visit('/analitika'),
        },
        jeAdmin && {
            natpis: 'Akademski kalendar',
            Ikonica: FaCalendarAlt,
            boja: 'bg-akcija-analitika',
            klik: () => router.visit('/admin/kalendar'),
        },
        donacijeUkljucene && {
            natpis: 'Podrži arhiv',
            Ikonica: FaHeart,
            boja: 'bg-akcija-donacija',
            klik: () => router.visit('/podrzi'),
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
        {
            natpis: tema === 'tamna' ? 'Uključi svetlu temu' : 'Uključi tamnu temu',
            Ikonica: MdContrast,
            boja: 'bg-akcija-tema',
            klik: promeniTemu,
        },
        // Odjava je uvek poslednja, na svakoj stranici.
        ulogovanKorisnik && {
            natpis: 'Odjavi se',
            Ikonica: MdLogout,
            boja: 'bg-akcija-profil',
            klik: odjaviKorisnika,
        },
    ].filter(Boolean);

    return(
        <header className="relative z-40 flex flex-wrap items-stretch gap-x-4 bg-glava px-2.5 md:px-6">
            <div className="flex flex-none items-center">
                <Logo/>
            </div>

            {departmani && (
                <Departmani
                    smerovi={departmani}
                    className="order-last -mx-2.5 grid w-[calc(100%+1.25rem)] grid-cols-3 gap-1 border-t border-linija px-2 pt-2 md:order-none md:mx-0 md:flex md:w-auto md:min-w-0 md:flex-[999_1_720px] md:flex-wrap md:items-end md:self-end md:border-t-0 md:p-0"
                />
            )}

            <div className="ml-auto flex items-end self-end">
                <BurgerMenu stavke={radnje}/>
            </div>

            <Dialog
                naslov={verifikovan ? 'Objavi materijal' : 'Pošalji materijal'}
                prikaziDialog={prikaziDialogDodavanja}
                podesiPrikaziDialog={podesiPrikazDialogaDodavanja}
                sadrzaj={
                    <ObjavaMaterijala
                        pocetno={pocetnoSlanje}
                        podesiPrikazDialoga={podesiPrikazDialogaDodavanja}
                        otvoriRegistraciju={() => { podesiPrikazDialogaDodavanja(false); otvoriRegistraciju(); }}
                    />
                }
            />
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