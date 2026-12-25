import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, usePage } from '@inertiajs/react';
import Navbar from "../Komponente/Alati/Navbar";
import CustomSelect from '../Komponente/Alati/CustomSelect';
import ServisMaterijala from '../PomocniAlati/Servisi/ServisMaterijala';
import { generisiSkolskeGodine } from '../PomocniAlati/SkolskeGodine';
import ServisPodtipovaMaterijala from '../PomocniAlati/Servisi/ServisPodtipovaMaterijala';
import PrikazMaterijala from '../Komponente/PrikazMaterijala';
import Komentari from '../Komponente/Komentari';
import { IspitiSmera } from '../Komponente/IspitniRok';
import PretragaMaterijala from '../Komponente/Alati/PretragaMaterijala';
import { koristiGlobalniKontekst } from '../Konteksti';
import { pretplatiSeNaPromenuMaterijala } from '../PomocniAlati/dogadjajiMaterijala';
import { CircularProgress } from '@mui/material';
import TablePagination from '@mui/material/TablePagination';
import { FaTimes, FaFileArchive } from "react-icons/fa";
import { prikaziToastNotifikaciju } from '../PomocniAlati/ToastNotifikacijaServis';
import TipToastNotifikacije from '../PomocniAlati/TipToastNotifikacije';
import { izgledDepartmana } from '../PomocniAlati/izgledDepartmana';
import skracenicaNivoaStudija from '../PomocniAlati/skracenicaNivoaStudija';
import { otvoriSlanje, pitajGrupu, podtipRoka } from '../PomocniAlati/slanjeMaterijala';
import { GLAVNO_DUGME, SPOREDNO_DUGME } from '../PomocniAlati/klaseFormi';

// Sentinel opcija za "Svi predmeti" – koristi se u pretraživom selectu predmeta.
const SVI_PREDMETI = { predmet_id: 0, naziv: 'Svi predmeti' };

// Prelaz sa smera na smer iz zaglavlja koristi istu stranicu, pa `key`
// po adresi poništava filtere i materijale prethodnog smera.
export default function Materijal(props) {
    const { url } = usePage();

    return <SadrzajSmera key={url} {...props}/>;
}

function SadrzajSmera({predmeti, smer, tipoviMaterijala, ispitniRok}) {

    const { podesiPodatke } = koristiGlobalniKontekst();

    const dostupneSkolskeGodine = generisiSkolskeGodine();

    // Predmet izabran u zaglavlju stiže kroz adresu (?predmet=ID).
    const { url: adresa } = usePage();
    const predmetIzAdrese = () => {
        const id = Number(new URLSearchParams(adresa.split('?')[1]).get('predmet'));
        return predmeti.some(p => p.predmet_id === id) ? id : 0;
    };

    // Napuni globalni kontekst tipovima materijala da dijalog izmene
    // (DialogIzmenaMaterijala) ima opcije za tip/podtip i kad se uđe direktno
    // na stranicu smera (bez prethodne posete početnoj strani).
    useEffect(() => {
        podesiPodatke(prethodni => ({
            ...prethodni,
            dostupniTipoviMaterijala: tipoviMaterijala,
        }));
    }, [tipoviMaterijala]);

    const [izabraneInformacije, podesiIzabraneInformacije] = useState(() => ({
        izabranPredmet: predmetIzAdrese(),
        izabranaGodina: '',
        izabraniTipMaterijala: '',
        izabraniPodTipMaterijala: '',
        izabranaSkolskaGodina: '',
        izabranaOpcijaSortiranja: {naziv: 'Datum opadajuće', vrednost: 'Datum opadajuće', kolonaSortiranja:'datum_dodavanja', pravacSortiranja:'desc'},
        izabranaStranica: 0,
        izabranBrMaterijalaPoStranici: 10,
    }))

    const [dostupneInformacije, podesiDostupneInformacije] = useState({
        dostupniPredmeti: predmeti,
        dostupanSmer: smer,
        dostupniTipoviMaterijala: tipoviMaterijala,
        dostupniPodTipoviMaterijala: '',
        dostupniMaterijali: '',
        dostupneGodine: '',
        dostupneSkolskeGodine: dostupneSkolskeGodine,
        dostupneOpcijeSortiranja: [
            {naziv: 'Datum rastuće', vrednost: 1, kolonaSortiranja:'datum_dodavanja', pravacSortiranja:'asc'},
            {naziv: 'Datum opadajuće', vrednost: 2, kolonaSortiranja:'datum_dodavanja', pravacSortiranja:'desc'},
            {naziv: 'Naziv rastuće', vrednost: 3, kolonaSortiranja:'naziv', pravacSortiranja:'asc'},
            {naziv: 'Naziv opadajuće', vrednost: 4, kolonaSortiranja:'naziv', pravacSortiranja:'desc'}],
        brDostupnihMaterijala: 10,
    })

    const [zakljucajPodTipoveMaterijala, podesiZakljucavanjePodMaterijala] = useState(true)
    const [ucitavanje, podesiUcitavanje] = useState(false);
    // Samo na telefonu: filteri su sklopljeni iza dugmeta „Filteri“.
    const [filteriOtvoreni, podesiFiltereOtvorene] = useState(false);

    // Rezultati pretrage iz trake (null = nema aktivne pretrage, prikazuje se redovna lista).
    const [pretragaRezultati, podesiPretraguRezultati] = useState(null);

    const zaustaviPrviRenderTipovi = useRef(true);
    const zaustaviPrviRenderPodTipovi = useRef(true);
    const zaustaviPrviRenderMaterijal = useRef(true);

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

    const obradiPromenuBrMaterijalaPoStranici = (dogadjaj) => {
        azurirajPoljeIzabraneInformacije("izabranBrMaterijalaPoStranici", parseInt(dogadjaj.target.value, 10));
        azurirajPoljeIzabraneInformacije("izabranaStranica", 0);
    }

    useEffect(()=>{
        if(smer.nivo_studija_id === 2){
            azurirajPoljeDostupneInformacije("dostupneGodine",[
                {naziv: "1.godina", vrednost: 1},
                {naziv: "2.godina", vrednost: 2}
            ])
        }else{
           azurirajPoljeDostupneInformacije("dostupneGodine",[
                {naziv: "1.godina", vrednost: 1},
                {naziv: "2.godina", vrednost: 2},
                {naziv: "3.godina", vrednost: 3}
            ])
        }
    }, [])

    useEffect(()=>{
        const godina = izabraneInformacije.izabranaGodina?.vrednost;
        // Promena godine poništava predmet. Pri prvom prikazu godine nema, pa ostaje onaj iz adrese,
        // a novi objekat stanja pokreće prvo učitavanje materijala.
        podesiIzabraneInformacije(prosli => ({ ...prosli, izabranPredmet: godina ? 0 : prosli.izabranPredmet }));
        azurirajPoljeDostupneInformacije(
            'dostupniPredmeti',
            godina ? predmeti.filter(objekat => objekat.godina === godina) : predmeti
        )
    }, [izabraneInformacije.izabranaGodina])

    useEffect(()=>{
        if(zaustaviPrviRenderTipovi.current){
            zaustaviPrviRenderTipovi.current = false
            return
        }
        if(!izabraneInformacije.izabraniPodTipMaterijala){
            podesiZakljucavanjePodMaterijala(true)
        }
        async function prezumiPodTipoveMaterijala(){
            const filteri = {
                tip_materijala_id: izabraneInformacije.izabraniTipMaterijala.tip_materijala_id
            }

            const dostupniPodTipoviMaterijala = await ServisPodtipovaMaterijala.vratiPodTipoveMaterijala(filteri);
            azurirajPoljeDostupneInformacije('dostupniPodTipoviMaterijala', dostupniPodTipoviMaterijala)
        }
        prezumiPodTipoveMaterijala()
        azurirajPoljeIzabraneInformacije('izabraniPodTipMaterijala', '')
    }, [izabraneInformacije.izabraniTipMaterijala])

    useEffect(()=>{
        if(zaustaviPrviRenderPodTipovi.current){
            zaustaviPrviRenderPodTipovi.current = false
            return
        }
        if(dostupneInformacije.dostupniPodTipoviMaterijala && dostupneInformacije.dostupniPodTipoviMaterijala.length > 0){
            podesiZakljucavanjePodMaterijala(false)
        }
    }, [dostupneInformacije.dostupniPodTipoviMaterijala])

    async function preuzmiMaterijale() {
        const url = window.location.pathname.split('/');

        let filteri = {
            predmet_id: izabraneInformacije.izabranPredmet,
            podtip_materijala_id: izabraneInformacije.izabraniPodTipMaterijala,
            smer_id: url[url.length - 1],
            godina: izabraneInformacije.izabranaGodina.vrednost,
            tip_materijala_id: izabraneInformacije.izabraniTipMaterijala.tip_materijala_id,
            skolska_godina: izabraneInformacije.izabranaSkolskaGodina.naziv,
            kolonaSortiranja: izabraneInformacije.izabranaOpcijaSortiranja.kolonaSortiranja,
            pravacSortiranja: izabraneInformacije.izabranaOpcijaSortiranja.pravacSortiranja,
            stranica: izabraneInformacije.izabranaStranica + 1,
            poStranici: izabraneInformacije.izabranBrMaterijalaPoStranici,
        };

        try {
            podesiUcitavanje(true);
            azurirajPoljeDostupneInformacije('dostupniMaterijali', '');

            const odgovor = await ServisMaterijala.vratiMaterijale(filteri, { tiho: true });

            // Servis vraća false kad nema materijala.
            azurirajPoljeDostupneInformacije('dostupniMaterijali', odgovor ? odgovor.data : []);
            azurirajPoljeDostupneInformacije('brDostupnihMaterijala', odgovor ? odgovor.total : 0);
            podesiPretraguRezultati(null); // promena filtera poništava aktivnu pretragu
        } catch (err) {
            return
        } finally {
            podesiUcitavanje(false);
        }
    }

    useEffect(() => {
        if (zaustaviPrviRenderMaterijal.current) {
            zaustaviPrviRenderMaterijal.current = false;
            return;
        }

        preuzmiMaterijale();
    }, [izabraneInformacije]);

    // Osveži listu kad se materijal doda/izmeni/obriše bilo gde u aplikaciji.
    useEffect(() => {
        return pretplatiSeNaPromenuMaterijala(() => preuzmiMaterijale());
    }, [izabraneInformacije]);

    // Opcije za pretraživi select predmeta (uvek sa "Svi predmeti" na vrhu).
    const opcijePredmeta = useMemo(() => {
        const lista = Array.isArray(dostupneInformacije.dostupniPredmeti)
            ? dostupneInformacije.dostupniPredmeti
            : [];
        return [SVI_PREDMETI, ...lista];
    }, [dostupneInformacije.dostupniPredmeti]);

    // Trenutno izabrani predmet kao objekat (za kontrolu CustomSelect-a).
    const izabranPredmetObjekat = useMemo(() => {
        if (!izabraneInformacije.izabranPredmet) return SVI_PREDMETI;
        return (
            opcijePredmeta.find(
                (p) => p.predmet_id === izabraneInformacije.izabranPredmet
            ) || SVI_PREDMETI
        );
    }, [opcijePredmeta, izabraneInformacije.izabranPredmet]);

    const izabranPredmet = izabranPredmetObjekat === SVI_PREDMETI ? null : izabranPredmetObjekat;

    // Forma za slanje iz menija kreće od smera i predmeta koji su ovde otvoreni.
    useEffect(() => {
        podesiPodatke((prethodni) => ({ ...prethodni, mestoSlanja: { smer, predmet: izabranPredmet } }));
        return () => podesiPodatke((prethodni) => ({ ...prethodni, mestoSlanja: null }));
    }, [smer, izabranPredmet]);

    // „Imaš blanket?“ uz završen ispit: forma je već popunjena tim rokom.
    const posaljiBlanket = (predmetId, sekcija) => otvoriSlanje({
        smer,
        predmet: predmeti.find((p) => p.predmet_id === predmetId),
        tip: 'Ispit',
        podtip: podtipRoka(sekcija.rok),
        skolskaGodina: sekcija.skolska_godina,
    });

    // Broj aktivnih filtera (za indikator na ikonici i dugme za reset).
    const brojAktivnihFiltera = useMemo(() => {
        let broj = 0;
        if (izabraneInformacije.izabranaSkolskaGodina) broj++;
        if (izabraneInformacije.izabraniTipMaterijala) broj++;
        if (izabraneInformacije.izabraniPodTipMaterijala) broj++;
        if (izabraneInformacije.izabranaOpcijaSortiranja?.kolonaSortiranja !== 'datum_dodavanja'
            || izabraneInformacije.izabranaOpcijaSortiranja?.pravacSortiranja !== 'desc') broj++;
        return broj;
    }, [
        izabraneInformacije.izabranaSkolskaGodina,
        izabraneInformacije.izabraniTipMaterijala,
        izabraneInformacije.izabraniPodTipMaterijala,
        izabraneInformacije.izabranaOpcijaSortiranja,
    ]);

    const resetujFiltere = () => {
        podesiIzabraneInformacije((prosli) => ({
            ...prosli,
            izabraniTipMaterijala: '',
            izabraniPodTipMaterijala: '',
            izabranaSkolskaGodina: '',
            izabranaOpcijaSortiranja: {naziv: 'Datum opadajuće', vrednost: 'Datum opadajuće', kolonaSortiranja:'datum_dodavanja', pravacSortiranja:'desc'},
            izabranaStranica: 0,
        }));
        podesiZakljucavanjePodMaterijala(true);
    };

    const izaberiPredmet = (vrednost) => {
        const predmetId = vrednost && vrednost.predmet_id ? vrednost.predmet_id : 0;
        azurirajPoljeIzabraneInformacije('izabranPredmet', predmetId);
        azurirajPoljeIzabraneInformacije('izabranaStranica', 0);
    };

    // Klik na predmet u spisku ispita. Filter godine se skida ako bi sakrio taj predmet.
    const izaberiPredmetIspita = (predmetId) => {
        const predmet = predmeti.find(p => p.predmet_id === predmetId);
        podesiIzabraneInformacije(prosli => ({
            ...prosli,
            izabranaGodina: prosli.izabranaGodina && prosli.izabranaGodina.vrednost !== predmet?.godina ? '' : prosli.izabranaGodina,
            izabranPredmet: predmetId,
            izabranaStranica: 0,
        }));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Eksport SVIH materijala (po trenutnim filterima) kao ZIP — preuzima se preko browsera.
    const eksportujMaterijale = () => {
        if (!dostupneInformacije.brDostupnihMaterijala) {
            prikaziToastNotifikaciju("Nema materijala za izabrane filtere.", TipToastNotifikacije.Info);
            return;
        }
        const url = window.location.pathname.split('/');
        const params = new URLSearchParams();
        params.set('smer_id', url[url.length - 1]);
        if (izabraneInformacije.izabranaGodina?.vrednost) params.set('godina', izabraneInformacije.izabranaGodina.vrednost);
        if (izabraneInformacije.izabranPredmet) params.set('predmet_id', izabraneInformacije.izabranPredmet);
        if (izabraneInformacije.izabraniTipMaterijala?.tip_materijala_id) params.set('tip_materijala_id', izabraneInformacije.izabraniTipMaterijala.tip_materijala_id);
        if (izabraneInformacije.izabraniPodTipMaterijala?.podtip_materijala_id) params.set('podtip_materijala_id', izabraneInformacije.izabraniPodTipMaterijala.podtip_materijala_id);
        if (izabraneInformacije.izabranaSkolskaGodina?.naziv) params.set('skolska_godina', izabraneInformacije.izabranaSkolskaGodina.naziv);

        prikaziToastNotifikaciju("Priprema ZIP arhive je počela...", TipToastNotifikacije.Info);
        window.location.href = `/materijali/eksport?${params.toString()}`;
    };

    // Lista koja se prikazuje: rezultati pretrage ako je aktivna, inače redovna lista.
    const prikazaniMaterijali = pretragaRezultati ?? dostupneInformacije.dostupniMaterijali;

    const nemaMaterijala =
        !ucitavanje &&
        Array.isArray(prikazaniMaterijali) &&
        prikazaniMaterijali.length === 0;

    const izgled = izgledDepartmana(smer.departman);
    const imaIzbora = brojAktivnihFiltera > 0 || izabraneInformacije.izabranPredmet !== 0;
    const brojZaPrikaz = pretragaRezultati
        ? pretragaRezultati.length
        : dostupneInformacije.brDostupnihMaterijala;

    // Arhiv je ovde stvarno prazan, nije ga ispraznio filter ili pretraga.
    const praznaArhiva = nemaMaterijala && !pretragaRezultati && brojAktivnihFiltera === 0 && !izabraneInformacije.izabranaGodina;

    const ponistiSve = () => {
        resetujFiltere();
        izaberiPredmet(SVI_PREDMETI);
    };

    return(
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-cover bg-center blur-sm opacity-60 z-0" style={{
                    backgroundImage: `url('/storage/images/${smer.departman.toLowerCase().replace(/\s+/g, '_')}.jpg')`,
                }}
                ></div>
            <div  className="relative z-10">
                <Navbar/>
                <main className="mx-auto flex max-w-[1440px] flex-col gap-3 px-3 pt-3 pb-10 text-tekst sm:gap-5 sm:px-6 sm:pt-6">
                    <div className={`${izgled.pozadina} rounded-pregrada px-4 pt-1 pb-3.5 text-white sm:rounded-ploca sm:px-6 sm:pt-3 sm:pb-5`}>
                        <nav aria-label="Putanja" className="flex flex-wrap items-center gap-x-1.5 text-sitno">
                            <Link href="/" className="flex min-h-11 items-center font-bold underline">Početna</Link>
                            <span>/ {smer.departman} / {smer.nivo_studija}</span>
                            {izabranPredmetObjekat !== SVI_PREDMETI && <span>/ {smer.naziv_smera}</span>}
                        </nav>
                        <h1 className="text-h1 [overflow-wrap:anywhere]">
                            {izabranPredmetObjekat !== SVI_PREDMETI ? izabranPredmetObjekat.naziv : smer.naziv_smera}
                        </h1>
                    </div>

                    <div className={`${izgled.ivica} flex flex-col gap-3 rounded-t-kartica rounded-b-ploca border-t-8 bg-staklo p-2.5 sm:px-4 sm:py-3.5`}>
                        <div className="flex gap-2">
                            <PretragaMaterijala
                                klase="min-w-0 flex-1"
                                podesiRezultate={podesiPretraguRezultati}
                                inicijalniMaterijali={null}
                            />
                            <button
                                type="button"
                                aria-expanded={filteriOtvoreni}
                                onClick={() => podesiFiltereOtvorene(!filteriOtvoreni)}
                                className="h-12 shrink-0 cursor-pointer rounded-polje border border-linija-polja bg-list px-3 font-bold sm:hidden"
                            >
                                Filteri{brojAktivnihFiltera > 0 ? ` (${brojAktivnihFiltera})` : ''}
                            </button>
                        </div>

                        <div className={`${filteriOtvoreni ? 'flex' : 'hidden'} flex-col gap-3 sm:flex`}>
                            <div role="group" aria-label="Tip materijala" className="flex flex-wrap gap-2">
                                {(dostupneInformacije.dostupniTipoviMaterijala || []).map((tip) => {
                                    const izabran = izabraneInformacije.izabraniTipMaterijala?.tip_materijala_id === tip.tip_materijala_id;

                                    return (
                                        <button
                                            key={tip.tip_materijala_id}
                                            type="button"
                                            aria-pressed={izabran}
                                            onClick={() => azurirajPoljeIzabraneInformacije("izabraniTipMaterijala", izabran ? '' : tip)}
                                            className={`h-11 cursor-pointer rounded-dugme border-2 border-tekst px-4 text-sitno font-bold ${izabran ? 'bg-tekst text-list' : ''}`}
                                        >
                                            {tip.naziv}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                                <CustomSelect
                                    klase={"w-full"}
                                    labela={"Pretraži / izaberi predmet"}
                                    opcije={opcijePredmeta}
                                    vrednost={izabranPredmetObjekat}
                                    podesiSelektovaneOpcije={izaberiPredmet}
                                />
                                <CustomSelect
                                    klase={"w-full"}
                                    labela={"Godina studija"}
                                    opcije={dostupneInformacije.dostupneGodine || []}
                                    vrednost={izabraneInformacije.izabranaGodina}
                                    podesiSelektovaneOpcije={(vrednost) => {
                                        if (!vrednost) return;
                                        azurirajPoljeIzabraneInformacije("izabranaGodina", vrednost);
                                    }}
                                />
                                <CustomSelect
                                    klase={"w-full"}
                                    labela={"Školska godina"}
                                    opcije={dostupneInformacije.dostupneSkolskeGodine}
                                    vrednost={izabraneInformacije.izabranaSkolskaGodina}
                                    podesiSelektovaneOpcije={(vrednost) => {
                                        azurirajPoljeIzabraneInformacije("izabranaSkolskaGodina", vrednost);
                                    }}
                                />
                                <CustomSelect
                                    klase={"w-full"}
                                    labela={"Podtip materijala"}
                                    opcije={dostupneInformacije.dostupniPodTipoviMaterijala}
                                    vrednost={izabraneInformacije.izabraniPodTipMaterijala}
                                    podesiSelektovaneOpcije={(vrednost) => {
                                        azurirajPoljeIzabraneInformacije("izabraniPodTipMaterijala", vrednost);
                                    }}
                                    zakljucana={zakljucajPodTipoveMaterijala}
                                    tooltipTekst='Izaberite tip materijala'
                                />
                                <CustomSelect
                                    klase={"w-full"}
                                    labela={"Sortiranje"}
                                    opcije={dostupneInformacije.dostupneOpcijeSortiranja}
                                    vrednost={izabraneInformacije.izabranaOpcijaSortiranja}
                                    podesiSelektovaneOpcije={(vrednost) => {
                                        if (!vrednost) return;
                                        azurirajPoljeIzabraneInformacije("izabranaOpcijaSortiranja", vrednost);
                                    }}
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => podesiFiltereOtvorene(false)}
                                className="min-h-12 cursor-pointer rounded-dugme bg-brend px-5 font-bold text-white sm:hidden"
                            >
                                Prikaži rezultate ({brojZaPrikaz})
                            </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p role="status" className="text-sitno text-tekst-2">
                                {ucitavanje ? 'Učitavanje materijala…' : `Ukupno materijala: ${brojZaPrikaz}`}
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                {imaIzbora && (
                                    <button
                                        type="button"
                                        onClick={ponistiSve}
                                        className="flex min-h-11 cursor-pointer items-center gap-1 text-sitno font-bold underline"
                                    >
                                        <FaTimes size={12} aria-hidden="true"/> Poništi{brojAktivnihFiltera > 0 ? ` (${brojAktivnihFiltera})` : ''}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={eksportujMaterijale}
                                    disabled={!dostupneInformacije.brDostupnihMaterijala}
                                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-dugme bg-akcija-objavi px-4 text-sitno font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                                    title="Preuzmi sve materijale po filterima kao ZIP"
                                >
                                    <FaFileArchive size={14} aria-hidden="true"/> Eksport (ZIP)
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Desno: ispiti u sledećem roku (izabrani predmet ili svi predmeti smera) i komentari o predmetu.
                        Na telefonu su ispiti iznad materijala (osim kad je arhiv prazan), a komentari ispod. */}
                    <div className="flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-start">
                    <div className="flex min-w-0 flex-1 flex-col gap-3 sm:gap-5">
                    {ucitavanje ? (
                        <div className="flex flex-col items-center gap-4 rounded-ploca bg-staklo p-10">
                            <CircularProgress color="error" size={56}/>
                            <span className="font-medium text-tekst-2">Učitavanje materijala...</span>
                        </div>
                    ) : praznaArhiva ? (
                        <section aria-labelledby="prazna-arhiva" className="flex flex-col items-start gap-3 rounded-pregrada bg-staklo p-5 sm:p-8">
                            <h2 id="prazna-arhiva" className="text-h2 [overflow-wrap:anywhere]">
                                Još nema materijala za {izabranPredmet ? izabranPredmet.naziv : `smer ${smer.naziv_smera}`}
                            </h2>
                            <p>Imaš blanket, skriptu ili beleške? Pošalji ih, nalog nije potreban. Može i slika telefonom ili link ka Drive folderu.</p>
                            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                                <button type="button" onClick={() => otvoriSlanje()} className={GLAVNO_DUGME}>Pošalji materijal</button>
                                <button type="button" onClick={() => pitajGrupu(smer, izabranPredmet)} className={SPOREDNO_DUGME}>Pitaj grupu</button>
                            </div>
                        </section>
                    ) : nemaMaterijala ? (
                        <div className="flex flex-col items-start gap-3 rounded-pregrada bg-staklo p-5">
                            <p className="font-bold">Nema materijala za izabrane filtere.</p>
                            {imaIzbora && (
                                <button
                                    type="button"
                                    onClick={ponistiSve}
                                    className="h-11 cursor-pointer rounded-polje border border-linija-polja bg-list px-4 font-medium"
                                >
                                    Poništi filtere
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <PrikazMaterijala
                                key={izabraneInformacije.izabranPredmet}
                                materijali={prikazaniMaterijali}
                                prikaziInternuPretragu={false}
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
                    </div>
                    {(ispitniRok || izabranPredmetObjekat !== SVI_PREDMETI) && (
                        <aside className="contents min-w-0 lg:flex lg:w-85 lg:shrink-0 lg:flex-col lg:gap-5">
                            {ispitniRok && (
                                <IspitiSmera
                                    klase={praznaArhiva ? '' : 'order-first lg:order-none'}
                                    podaci={ispitniRok}
                                    nazivSmera={`${smer.naziv_smera} (${skracenicaNivoaStudija(smer.nivo_studija)})`}
                                    predmetId={izabranPredmetObjekat.predmet_id}
                                    izaberiPredmet={izaberiPredmetIspita}
                                    posaljiBlanket={posaljiBlanket}
                                    ivica={izgled.ivica}
                                />
                            )}
                            {izabranPredmetObjekat !== SVI_PREDMETI && (
                                <Komentari
                                    key={izabraneInformacije.izabranPredmet}
                                    predmetId={izabraneInformacije.izabranPredmet}
                                    naslov="Komentari o predmetu"
                                    ivica={izgled.ivica}
                                />
                            )}
                        </aside>
                    )}
                    </div>
                </main>
            </div>
        </div>
    )
}
