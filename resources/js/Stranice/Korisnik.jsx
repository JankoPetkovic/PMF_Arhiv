import Navbar from "../Komponente/Alati/Navbar"
import CustomSelect from "../Komponente/Alati/CustomSelect";
import { useEffect, useState, useRef } from "react";
import ServisSmerova from "../PomocniAlati/Servisi/ServisSmerova";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import StatusVerifikacije from "../PomocniAlati/StatusVerifikacije";
import PrikazMaterijala from "../Komponente/PrikazMaterijala";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";
import TablePagination from '@mui/material/TablePagination';
import { CircularProgress } from '@mui/material';
import { FiDownload } from "react-icons/fi";
import InputPoljeSaGreskom from "../Komponente/Alati/InputPoljeSaGreskom";
import { router, usePage } from "@inertiajs/react";
import BrisanjeNaloga from "../Komponente/BrisanjeNaloga";
import ServisDepartmana from "../PomocniAlati/Servisi/ServisDepartmana";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import ServisPredmeta from "../PomocniAlati/Servisi/ServisPredmeta";
import ServisNivoaStudija from "../PomocniAlati/Servisi/ServisNivoaStudija";
import PromenaSifreKodom from "../Komponente/PromenaSifreKodom";
import PotvrdaVerifikacijeKodom from "../Komponente/PotvrdaVerifikacijeKodom";
import RucnaVerifikacija from "../Komponente/RucnaVerifikacija";
import { GLAVNO_DUGME } from "../PomocniAlati/klaseFormi";


const VRSTE_DODAVANJA = [
    ['departman', 'Departman'],
    ['smer', 'Smer'],
    ['predmet', 'Predmet'],
];

const PREUZIMANJA_ADMINA = [
    ['/export-problema', 'Lista problema'],
    ['/export-korisnickih-akcija', 'Lista korisničkih akcija'],
    ['/export-strukture-fakulteta', 'Strukture fakulteta'],
];

const PREUZIMANJA_MENADZERA = PREUZIMANJA_ADMINA.filter(([adresa]) => adresa !== '/export-korisnickih-akcija');

function Preuzimanja({ stavke }) {
    return (
        <div>
            <h3 className="pb-1.5 font-sans text-sitno font-bold">Preuzimanja</h3>
            {stavke.map(([adresa, natpis]) => (
                <a
                    key={adresa}
                    href={adresa}
                    className="flex min-h-12 items-center justify-between gap-2.5 border-t border-linija px-1 font-bold"
                >
                    {natpis}
                    <FiDownload size={22} aria-hidden="true" className="shrink-0 text-uspeh" />
                </a>
            ))}
        </div>
    );
}

export default function Korisnik(podaci){
    const korisnik = podaci.korisnik

    const [ucitavanje, podesiUcitavanje] = useState(false);
    const [dostupneInformacije, podesiDostupneInformacije] = useState({
        dostupniDepartmani: {},
        dostupniSmerovi: podaci.dostupniSmerovi,
        dostupniNivoiStudija: {},
        dostupniMaterijali: {},
        brDostupnihMaterijala: 10,
        // dostupniPredmeti: podaci.dostupniPredmeti,
        dostupneGodine: [
            {vrednost: 1, naziv: "1.godina"},
            {vrednost: 2, naziv: "2.godina"},
            {vrednost: 3, naziv: "3.godina"}
        ]
    })
    const [izabraneInformacije, podesiIzabraneInformacije] = useState({
        izabraniSmerovi: korisnik.smerovi_korisnika,
        izabranBrMaterijalaPoStranici: 10,
        izabranaStranica: 0,
        izabranaOpcija: "departman"
        // izabraniPredmeti: korisnik.predmeti_korisnika,
        // izabranaGodina: korisnik.godina,
    })
    const [zakljucavanjeSelecta, podesiZakljucavanjeSelecta] = useState({
        selectSmera: true,
        // selectGodina: true,
        // selectPredmeta: true, 
    });
    const [noveInformacije, podesiNoveInformacije] = useState({
        noviDepartmanNaziv: "",
        noviSmerNaziv: "",
        noviSmerDepartman: "",
        noviSmerNivoStudija: "",
        noviPredmetNaziv: "",
        noviPredmetSmer: "",
        noviPredmetGodina: "",
    })

    const [resetEmailPoslat, podesiResetEmailPoslat] = useState(false);
    const [ucitavanjeReseta, podesiUcitavanjeReseta] = useState(false);
    const [cekaKodVerifikacije, podesiCekaKodVerifikacije] = useState(podaci.cekaKodVerifikacije);
    const [saljeKodVerifikacije, podesiSaljeKodVerifikacije] = useState(false);
    // Na telefonu su materijali jedna od pregrada; neverifikovanom se prvo prikaže nalog.
    const [pregrada, podesiPregradu] = useState(
        korisnik.status_verifikacije?.verifikovan ? 'materijali' : 'nalog'
    );

    const azurirajPolje = (setter, nazivPolja, vrednost) => {
        setter((prosli) => ({
            ...prosli,
            [nazivPolja]: vrednost,
        }));
    };

    const azurirajPoljeDostupneInformacije = (polje, vrednost) =>
        azurirajPolje(podesiDostupneInformacije, polje, vrednost);

    const azurirajPoljeIzabraneInformacije = (polje, vrednost) =>
        azurirajPolje(podesiIzabraneInformacije, polje, vrednost);
    
    const azurirajZakljucavanjeSelecta = (polje, vrednost) =>
        azurirajPolje(podesiZakljucavanjeSelecta, polje, vrednost);

    const azurirajPoljeNoveInformacije = (polje, vrednost) =>
        azurirajPolje(podesiNoveInformacije, polje, vrednost);

    const obradiPromenuBrMaterijalaPoStranici = (dogadjaj) => {
        azurirajPoljeIzabraneInformacije("izabranBrMaterijalaPoStranici", parseInt(dogadjaj.target.value, 10));
        azurirajPoljeIzabraneInformacije("izabranaStranica", 0);
    }

    const obradiDodavanje = async (pojam) =>{
        if(pojam == 'departman'){
            if(noveInformacije.noviDepartmanNaziv){
                ServisDepartmana.dodajDepartman(noveInformacije.noviDepartmanNaziv);
            } else {
                prikaziToastNotifikaciju("Morate izabrati sve opcije", TipToastNotifikacije.Info)
                return
            }
        } else if(pojam == 'smer'){
            console.log(noveInformacije)
            if(noveInformacije.noviSmerNaziv && noveInformacije.noviSmerDepartman && noveInformacije.noviSmerNivoStudija){
                const opcije = {
                    nazivSmera: noveInformacije.noviSmerNaziv,
                    departman: noveInformacije.noviSmerDepartman,
                    nivoStudija: noveInformacije.noviSmerNivoStudija
                }
                ServisSmerova.dodajSmer(opcije)
            } else {
                prikaziToastNotifikaciju("Morate izabrati sve opcije", TipToastNotifikacije.Info)
                return
            }
        } else if(pojam == 'predmet'){
            if(noveInformacije.noviPredmetNaziv && noveInformacije.noviPredmetSmer && noveInformacije.noviPredmetGodina){
                const opcije = {
                    nazivPredmeta: noveInformacije.noviPredmetNaziv,
                    smer: noveInformacije.noviPredmetSmer,
                    godina: noveInformacije.noviPredmetGodina
                }
                ServisPredmeta.dodajPredmet(opcije)
            } else {
                prikaziToastNotifikaciju("Morate izabrati sve opcije", TipToastNotifikacije.Info)
                return
            }
        } else {
            prikaziToastNotifikaciju("Greska pri dodavanju", TipToastNotifikacije.Greska)
            return
        }
        router.reload()
    }

    const obradiCuvanjePromena = async () => {
        await ServisKorisnika.azurirajKorisnika(korisnik.korisnik_id, {
                izabraniSmerovi: izabraneInformacije.izabraniSmerovi.map(
                (smer) => smer.smer_id
                ),
            },
            { withCredentials: true }
        );
    }

    const obradiSlanjeKoda = async () => {
        podesiUcitavanjeReseta(true);
        try {
            await ServisKorisnika.zatraziResetSifre(korisnik.korisnicki_email);
            podesiResetEmailPoslat(true);
        } catch (_) {}
        finally {
            podesiUcitavanjeReseta(false);
        }
    };

    const produziVerifikaciju = async () => {
        podesiSaljeKodVerifikacije(true);
        try {
            if (await ServisKorisnika.verifikujKorisnika(korisnik.korisnicki_email)) {
                podesiCekaKodVerifikacije(true);
            }
        } finally {
            podesiSaljeKodVerifikacije(false);
        }
    }

    useEffect(()=>{
        const vratiDepartmane = async () => {
            const departmani = await ServisDepartmana.vratiDepartmane();
            azurirajPoljeDostupneInformacije('dostupniDepartmani', departmani);
        }
        const vratiSmerove = async () => {
            const smerovi = await ServisSmerova.vratiSmerove({
                kolonaSortiranja: 'nivo_studija_id',
            });
            azurirajPoljeDostupneInformacije('dostupniSmerovi', smerovi);
        }
        const vratiNivoeStudija = async () => {
            const nivoiStudija = await ServisNivoaStudija.vratiNivoeStudija()
            azurirajPoljeDostupneInformacije('dostupniNivoiStudija', nivoiStudija);
        }

        vratiSmerove();
        vratiNivoeStudija();
        vratiDepartmane();
        azurirajZakljucavanjeSelecta('selectSmera', false)
    }, [])

    useEffect(() => {
        async function preuzmiMaterijale() {
            let filteri = {
                korisnik_id: korisnik.korisnik_id,
                stranica: izabraneInformacije.izabranaStranica + 1,
                poStranici: izabraneInformacije.izabranBrMaterijalaPoStranici,
            };

            try {
                podesiUcitavanje(true); 
                azurirajPoljeDostupneInformacije('dostupniMaterijali', '');

                const odgovor = await ServisMaterijala.vratiMaterijale(filteri);

                azurirajPoljeDostupneInformacije('dostupniMaterijali', odgovor.data);
                azurirajPoljeDostupneInformacije('brDostupnihMaterijala', odgovor.total);
            } catch (err) {
                return
            } finally {
                podesiUcitavanje(false); 
            }
        }

        preuzmiMaterijale();
    }, [izabraneInformacije.izabranaStranica, izabraneInformacije.izabranBrMaterijalaPoStranici]);

    const jeAdmin = korisnik.uloga == "Admin";
    // Nalog može da obriše samo njegov vlasnik, ne admin koji gleda tuđi profil.
    const { ulogovanKorisnik } = usePage().props;
    const svojProfil = ulogovanKorisnik?.korisnik_id === korisnik.korisnik_id;
    const jeMenadzer = korisnik.uloga == "Menadzer";
    const inicijali = `${korisnik.ime?.[0] ?? ''}${korisnik.prezime?.[0] ?? ''}`.toUpperCase();

    const pregrade = [
        { kljuc: 'materijali', natpis: 'Materijali', samoTelefon: true },
        { kljuc: 'nalog', natpis: 'Student' },
        { kljuc: 'lozinka', natpis: 'Lozinka' },
        (jeAdmin || jeMenadzer) && { kljuc: 'admin', natpis: jeAdmin ? 'Admin' : 'Menadžer' },
    ].filter(Boolean);

    // Panel ostaje montiran i kad je sakriven, da se ne izgubi uneto.
    // Na širokom ekranu, gde nema pregrade „Materijali“, tada se vidi nalog.
    const vidljivost = (kljuc) => {
        if (pregrada === kljuc) return 'flex';
        return kljuc === 'nalog' && pregrada === 'materijali' ? 'hidden lg:flex' : 'hidden';
    };

    const klaseJezicka = (kljuc) => {
        const izabran = 'bg-staklo text-tekst';
        const neizabran = 'bg-akcija-profil text-white';
        if (kljuc === 'nalog' && pregrada === 'materijali') {
            return `${neizabran} lg:bg-staklo lg:text-tekst`;
        }
        return pregrada === kljuc ? izabran : neizabran;
    };

    return(
       <div className="relative min-h-screen">
        <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>

        <div className="relative z-10">
            <Navbar />
            <main className="mx-auto flex max-w-[1640px] flex-col px-3 pt-4 pb-16 sm:px-6 sm:pt-7 lg:flex-row lg:items-start lg:gap-6">
                <aside aria-label="Nalog" className="w-full lg:order-2 lg:w-[26rem] lg:shrink-0">
                    <div className="flex items-end gap-1">
                        {pregrade.map(({ kljuc, natpis, samoTelefon }) => (
                            <button
                                key={kljuc}
                                type="button"
                                aria-pressed={pregrada === kljuc}
                                onClick={() => podesiPregradu(kljuc)}
                                className={`h-12.5 min-w-0 flex-1 cursor-pointer rounded-t-pregrada px-1 font-naslov text-lg font-extrabold sm:text-h3 ${samoTelefon ? 'lg:hidden' : ''} ${klaseJezicka(kljuc)}`}
                            >
                                {natpis}
                            </button>
                        ))}
                    </div>

                    <div className={`rounded-b-ploca bg-staklo p-4 sm:p-5 ${pregrada === 'materijali' ? 'hidden lg:block' : ''}`}>
                        <div className={`flex-col gap-4 ${vidljivost('nalog')}`}>
                            <div className="flex items-center gap-3.5">
                                <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-ploca bg-akcija-profil font-naslov text-h2 font-extrabold text-white">
                                    {inicijali}
                                </span>
                                <div className="min-w-0">
                                    <h2 className="text-h2 break-words">{korisnik.ime} {korisnik.prezime}</h2>
                                    <p className="text-sitno break-all text-tekst-2">{korisnik.korisnicki_email}</p>
                                </div>
                            </div>

                            <dl className="grid grid-cols-3 gap-2 border-y border-linija py-2.5">
                                {[['Ime', korisnik.ime], ['Prezime', korisnik.prezime], ['Broj indeksa', korisnik.broj_indeksa || '—']].map(([natpis, vrednost]) => (
                                    <div key={natpis} className="min-w-0">
                                        <dt className="text-sitno text-tekst-2">{natpis}</dt>
                                        <dd className="font-bold break-words">{vrednost}</dd>
                                    </div>
                                ))}
                            </dl>

                            <StatusVerifikacije
                                statusVerifikacije={korisnik.status_verifikacije}
                                produziVerifikaciju={produziVerifikaciju}
                                saljeKod={saljeKodVerifikacije}
                                cekaKod={cekaKodVerifikacije}
                            />

                            {/* Otvoren zahtev se vidi i kada polje za kod nije otvoreno. */}
                            {svojProfil && !cekaKodVerifikacije && korisnik.rucna_verifikacija_zatrazena && !korisnik.status_verifikacije?.verifikovan && (
                                <RucnaVerifikacija email={korisnik.korisnicki_email} />
                            )}

                            {cekaKodVerifikacije && (
                                <div className="border-t border-linija pt-4">
                                    <PotvrdaVerifikacijeKodom
                                        email={korisnik.korisnicki_email}
                                        naPonovnoSlanje={produziVerifikaciju}
                                        naUspeh={() => {
                                            podesiCekaKodVerifikacije(false);
                                            router.reload();
                                        }}
                                    />
                                </div>
                            )}

                            <CustomSelect
                                klase="w-full"
                                viseOpcija = {true}
                                brojIzabranihOpcija = {5}
                                opcije={dostupneInformacije.dostupniSmerovi}
                                vrednost={izabraneInformacije.izabraniSmerovi}
                                podesiSelektovaneOpcije={(vrednost) => {
                                    azurirajPoljeIzabraneInformacije(
                                        "izabraniSmerovi",
                                        vrednost
                                    );
                                }}
                                labela={"Vaši smerovi"}
                                zakljucana={zakljucavanjeSelecta.selectSmera}
                                tooltipTekst={"Sačekaj"}
                                imeOpcije="naziv_smera"
                                nazivPlus="nivo_studija"
                            />
                            <button type="button" onClick={obradiCuvanjePromena} className={GLAVNO_DUGME}>
                                Sačuvaj
                            </button>
                        </div>

                        <div className={`flex-col gap-3.5 ${vidljivost('lozinka')}`}>
                            <h2 className="text-h2">Promena lozinke</h2>
                            {resetEmailPoslat ? (
                                <PromenaSifreKodom
                                    email={korisnik.korisnicki_email}
                                    naPonovnoSlanje={obradiSlanjeKoda}
                                />
                            ) : (
                                <>
                                    <p>
                                        Poslaćemo šestocifreni kod na adresu <strong className="break-all">{korisnik.korisnicki_email}</strong>, pa ga unesite ovde.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={obradiSlanjeKoda}
                                        disabled={ucitavanjeReseta}
                                        className={GLAVNO_DUGME}
                                    >
                                        {ucitavanjeReseta ? "Slanje..." : "Pošalji kod za promenu lozinke"}
                                    </button>
                                </>
                            )}

                            {svojProfil && <BrisanjeNaloga />}
                        </div>

                        {jeAdmin &&
                        <div className={`flex-col gap-3.5 ${vidljivost('admin')}`}>
                            <h2 className="text-h2">Admin podešavanja</h2>
                            <div role="group" aria-label="Šta se dodaje" className="flex flex-wrap gap-2">
                                {VRSTE_DODAVANJA.map(([kljuc, natpis]) => {
                                    const izabrana = izabraneInformacije.izabranaOpcija === kljuc;
                                    return (
                                        <button
                                            key={kljuc}
                                            type="button"
                                            aria-pressed={izabrana}
                                            onClick={() => azurirajPoljeIzabraneInformacije('izabranaOpcija', kljuc)}
                                            className={`h-11 cursor-pointer rounded-dugme border-2 border-tekst px-4 text-sitno font-bold ${izabrana ? 'bg-tekst text-list' : ''}`}
                                        >
                                            {natpis}
                                        </button>
                                    );
                                })}
                            </div>

                            {izabraneInformacije.izabranaOpcija == "departman" &&
                                <div className="flex w-full flex-col gap-3">
                                    <InputPoljeSaGreskom
                                        labela = {"Dodaj Departman"}
                                        vrednost = {noveInformacije.noviDepartmanNaziv}
                                        obradiPromenu={(e) => azurirajPoljeNoveInformacije('noviDepartmanNaziv', e.target.value)}
                                        greska = {false}
                                    />
                                    <button type="button" onClick={()=>{obradiDodavanje('departman')}} className={GLAVNO_DUGME}>
                                        Sačuvaj
                                    </button>
                                </div>
                            }

                            {izabraneInformacije.izabranaOpcija == "smer" &&
                                <div className="flex w-full flex-col gap-3">
                                    <InputPoljeSaGreskom
                                        labela = {"Dodaj Smer"}
                                        vrednost = {noveInformacije.noviSmerNaziv}
                                        obradiPromenu={(e) => azurirajPoljeNoveInformacije('noviSmerNaziv', e.target.value)}
                                        greska = {false}
                                    />
                                    <CustomSelect
                                        klase={'w-full'}
                                        labela={'Izaberi departman novog smera'}
                                        opcije={dostupneInformacije.dostupniDepartmani}
                                        vrednost={noveInformacije.noviSmerDepartman}
                                        podesiSelektovaneOpcije={(vrednost) => {
                                            azurirajPoljeNoveInformacije('noviSmerDepartman',vrednost)}}
                                    />
                                    <CustomSelect
                                        klase={'w-full'}
                                        labela={'Izaberi nivo studija novog smera'}
                                        opcije={dostupneInformacije.dostupniNivoiStudija}
                                        vrednost={noveInformacije.noviSmerNivoStudija}
                                        podesiSelektovaneOpcije={(vrednost) => {
                                            azurirajPoljeNoveInformacije('noviSmerNivoStudija',vrednost)}}
                                        imeOpcije="nivo_studija"
                                    />
                                    <button type="button" onClick={()=>{obradiDodavanje('smer')}} className={GLAVNO_DUGME}>
                                        Sačuvaj
                                    </button>
                                </div>
                            }

                            {izabraneInformacije.izabranaOpcija == "predmet" &&
                                <div className="flex w-full flex-col gap-3">
                                    <InputPoljeSaGreskom
                                        labela = {"Dodaj Predmet"}
                                        vrednost = {noveInformacije.noviPredmetNaziv}
                                        obradiPromenu={(e) => azurirajPoljeNoveInformacije('noviPredmetNaziv', e.target.value)}
                                        greska = {false}
                                    />
                                    <CustomSelect
                                        klase={'w-full'}
                                        labela={'Izaberi smer novog predmeta'}
                                        opcije={dostupneInformacije.dostupniSmerovi}
                                        vrednost={noveInformacije.noviPredmetSmer}
                                        podesiSelektovaneOpcije={(vrednost) => {
                                            azurirajPoljeNoveInformacije('noviPredmetSmer',vrednost)}}
                                        imeOpcije="naziv_smera"
                                        nazivPlus="nivo_studija"
                                    />
                                    <CustomSelect
                                        klase={'w-full'}
                                        labela={'Izaberi godinu novog predmet'}
                                        opcije={dostupneInformacije.dostupneGodine}
                                        vrednost={noveInformacije.noviPredmetGodina}
                                        podesiSelektovaneOpcije={(vrednost) => {
                                            azurirajPoljeNoveInformacije('noviPredmetGodina',vrednost)}}
                                    />
                                    <button type="button" onClick={()=>{obradiDodavanje('predmet')}} className={GLAVNO_DUGME}>
                                        Sačuvaj
                                    </button>
                                </div>
                            }

                            <Preuzimanja stavke={PREUZIMANJA_ADMINA} />
                        </div>}

                        {jeMenadzer &&
                        <div className={`flex-col gap-3.5 ${vidljivost('admin')}`}>
                            <h2 className="text-h2">Menadžerska podešavanja</h2>
                            <Preuzimanja stavke={PREUZIMANJA_MENADZERA} />
                        </div>}
                    </div>
                </aside>

                <section aria-label="Materijali korisnika" className={`min-w-0 flex-1 flex-col lg:order-1 lg:flex ${pregrada === 'materijali' ? 'mt-3 flex lg:mt-0' : 'hidden'}`}>
                    {ucitavanje ? (
                        <div className="flex justify-center items-center w-full py-20">
                            <CircularProgress color="error" size={80}/>
                        </div>
                    ) : (
                        <>
                            <PrikazMaterijala
                                materijali={dostupneInformacije.dostupniMaterijali}
                                tekst={"Materijali korisnika " + korisnik.ime +" "+ korisnik.prezime}
                            />
                            <div className="rounded-ploca bg-staklo">
                                <TablePagination
                                    component="div"
                                    count={dostupneInformacije.brDostupnihMaterijala}
                                    page={izabraneInformacije.izabranaStranica}
                                    onPageChange={(dogadjaj, novaStranica) => {
                                        azurirajPoljeIzabraneInformacije('izabranaStranica', novaStranica);
                                    }}
                                    rowsPerPage={izabraneInformacije.izabranBrMaterijalaPoStranici}
                                    onRowsPerPageChange={obradiPromenuBrMaterijalaPoStranici}
                                    labelRowsPerPage="Materijala po stranici:"
                                    rowsPerPageOptions={[5, 10, 20, 50]}
                                />
                            </div>
                        </>
                    )}
                </section>
            </main>
        </div>
    </div>
    )
}
