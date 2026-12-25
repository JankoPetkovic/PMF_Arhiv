import { useEffect, useState } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import axios from "axios";
import Navbar from "../Komponente/Alati/Navbar";
import CustomSelect from "../Komponente/Alati/CustomSelect";
import PostojeciMaterijali, { SpisakMaterijala } from "../Komponente/PostojeciMaterijali";
import { koristiGlobalniKontekst } from "../Konteksti";
import { useMetapodaciMaterijala } from "../PomocniAlati/Hooks/useMetapodaciMaterijala";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import skracenicaNivoaStudija from "../PomocniAlati/skracenicaNivoaStudija";
import { razlogGreske } from "../PomocniAlati/slanjeMaterijala";
import { datumPrikaz } from "../PomocniAlati/format";
import { GLAVNO_DUGME, IVICNO_DUGME, KLASE_POLJA, SPOREDNO_DUGME } from "../PomocniAlati/klaseFormi";

const velicina = (b) => (b < 1024 * 1024 ? `${Math.ceil(b / 1024)} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`);

// Podaci pod kojima se fajl objavljuje; popunjeni onim što je pošiljalac izabrao.
function FormaObjave({ poslati, radi, objavi }) {
    const { podaci } = koristiGlobalniKontekst();
    const [naziv, podesiNaziv] = useState(poslati.naziv);
    const m = useMetapodaciMaterijala(poslati.smer, {
        initialGodina: poslati.godina ? { naziv: `${poslati.godina}. Godina`, vrednost: poslati.godina } : null,
        initialPredmetId: poslati.predmet_id,
        initialTipNaziv: poslati.tip,
        initialPodtipNaziv: poslati.podtip,
        initialSkolskaGodinaNaziv: poslati.skolska_godina,
    });
    const spremno = naziv.trim() && m.izabraniPredmet && m.izabraniPodtip?.podtip_materijala_id && m.izabranaSkolskaGodina;

    const posalji = (dogadjaj) => {
        dogadjaj.preventDefault();
        if (!spremno || radi) return;
        objavi({
            naziv: naziv.trim(),
            predmet_id: m.izabraniPredmet.predmet_id,
            podtip_materijala_id: m.izabraniPodtip.podtip_materijala_id,
            skolska_godina: m.izabranaSkolskaGodina.naziv,
        });
    };

    return (
        <form noValidate onSubmit={posalji} className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-sitno font-bold">Naziv fajla</span>
                <input type="text" value={naziv} onChange={(e) => podesiNaziv(e.target.value)} className={KLASE_POLJA} />
            </label>
            <CustomSelect klase="w-full min-w-0" labela="Godina studija" opcije={m.dostupneGodine} vrednost={m.izabranaGodina} podesiSelektovaneOpcije={m.podesiIzabranugodinu} />
            <CustomSelect klase="w-full min-w-0" labela="Predmet" opcije={m.dostupniPredmeti} vrednost={m.izabraniPredmet} podesiSelektovaneOpcije={m.podesiIzabraniPredmet} zakljucana={!m.izabranaGodina || m.ucitavaPredmete} tooltipTekst="Izaberi godinu studija!" />
            <CustomSelect klase="w-full min-w-0" labela="Tip materijala" opcije={podaci.dostupniTipoviMaterijala || []} vrednost={m.izabraniTip} podesiSelektovaneOpcije={m.podesiIzabraniTip} />
            <CustomSelect klase="w-full min-w-0" labela="Podtip materijala" opcije={m.dostupniPodtipovi} vrednost={m.izabraniPodtip} podesiSelektovaneOpcije={m.podesiIzabraniPodtip} zakljucana={!m.izabraniTip?.tip_materijala_id || m.ucitavaPodtipove} tooltipTekst="Izaberi tip materijala!" />
            <CustomSelect klase="w-full min-w-0" labela="Akademska godina" opcije={m.dostupneSkolskeGodine} vrednost={m.izabranaSkolskaGodina} podesiSelektovaneOpcije={m.podesiIzabranaSkolskaGodinu} />
            <div className="sm:col-span-2">
                <PostojeciMaterijali
                    predmetId={m.izabraniPredmet?.predmet_id}
                    skolskaGodina={m.izabranaSkolskaGodina?.naziv}
                    tipId={m.izabraniTip?.tip_materijala_id}
                    podtipId={m.izabraniPodtip?.podtip_materijala_id}
                />
            </div>
            <button type="submit" disabled={!spremno || radi} aria-busy={radi} className={`${GLAVNO_DUGME} sm:col-span-2 sm:justify-self-start`}>
                {radi ? 'Objavljujem…' : 'Odobri i objavi'}
            </button>
        </form>
    );
}

function Poslati({ poslati, ukloniSaSpiska }) {
    const [otvoreno, podesiOtvoreno] = useState(false);
    const [potvrda, podesiPotvrdu] = useState(false);
    const [radi, podesiRadi] = useState(false);
    const adresa = `/admin/materijali/${poslati.id}`;
    const naslov = poslati.naziv ?? 'Link ka Drive folderu';

    const izvrsi = async (zahtev, poruka) => {
        podesiRadi(true);
        try {
            await zahtev();
            prikaziToastNotifikaciju(poruka, TipToastNotifikacije.Uspesno);
            ukloniSaSpiska(poslati.id);
        } catch (greska) {
            // 404: red je već obrađen, npr. u drugoj kartici.
            prikaziToastNotifikaciju(
                greska.response?.status === 404 ? 'Ovaj materijal je već obrađen. Osveži stranicu.' : razlogGreske(greska),
                TipToastNotifikacije.Greska
            );
            podesiRadi(false);
        }
    };

    return (
        <li className="flex flex-col gap-3 rounded-ploca bg-list p-4 sm:p-5">
            <div className="[overflow-wrap:anywhere]">
                <h2 className="text-h3">{naslov}</h2>
                <p>
                    {poslati.smer ? `${poslati.smer.naziv_smera} (${skracenicaNivoaStudija(poslati.smer.nivo_studija)})` : 'Smer je u međuvremenu obrisan'}
                    {poslati.predmet && <> · <b>{poslati.predmet}</b></>}
                    {poslati.podtip && ` · ${poslati.podtip}`}
                </p>
                <p className="text-sitno text-tekst-2">
                    {poslati.poslato && `${datumPrikaz(poslati.poslato)} · `}
                    {poslati.posiljalac ?? 'Bez naloga'}
                    {poslati.naziv && ` · ${velicina(poslati.velicina)}`}
                </p>
            </div>

            {poslati.vec_objavljen.length > 0 && (
                <div className="rounded-polje border-2 border-greska p-3">
                    <p className="font-bold text-greska">
                        {poslati.vec_objavljen.some((m) => m.predmet_id === poslati.predmet_id)
                            ? 'Isti fajl je već objavljen na ovom predmetu'
                            : 'Isti fajl je već objavljen na drugom predmetu'}
                    </p>
                    <SpisakMaterijala
                        materijali={poslati.vec_objavljen}
                        opis={(m) => `${m.smer}, ${m.predmet}, ${m.podtip}, ${m.skolska_godina}`}
                    />
                </div>
            )}

            {poslati.slika && otvoreno && (
                <img src={`${adresa}/fajl`} alt={`Pregled: ${poslati.naziv}`} className="max-h-[70vh] w-full rounded-polje bg-staklo object-contain" />
            )}

            <div className="flex flex-wrap gap-2">
                {poslati.veza ? (
                    <>
                        <a href={poslati.veza} target="_blank" rel="noopener noreferrer" className={IVICNO_DUGME}>Otvori na Drive-u</a>
                        <Link href={`/admin/import-drive?folder=${encodeURIComponent(poslati.veza)}&smer=${poslati.smer?.smer_id ?? ''}`} className={IVICNO_DUGME}>
                            Uvezi sa Drive-a
                        </Link>
                    </>
                ) : (
                    <>
                        <a href={`${adresa}/fajl`} target="_blank" rel="noopener noreferrer" className={IVICNO_DUGME}>Otvori fajl</a>
                        {poslati.smer && (
                            <button type="button" aria-expanded={otvoreno} onClick={() => podesiOtvoreno(!otvoreno)} className={IVICNO_DUGME}>
                                {otvoreno ? 'Sakrij podatke' : 'Pregledaj i objavi'}
                            </button>
                        )}
                    </>
                )}
                {!potvrda && (
                    <button type="button" disabled={radi} onClick={() => podesiPotvrdu(true)} className={IVICNO_DUGME}>
                        {poslati.veza ? 'Skini sa spiska' : 'Odbij'}
                    </button>
                )}
            </div>

            {potvrda && (
                <div role="alertdialog" aria-label="Potvrda" className="flex flex-col gap-2 rounded-polje border-2 border-greska p-3">
                    <p className="font-bold">{poslati.veza ? 'Skinuti link sa spiska?' : 'Odbiti materijal? Fajl se trajno briše.'}</p>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={radi} className={GLAVNO_DUGME} onClick={() => izvrsi(() => axios.delete(adresa), poslati.veza ? 'Link je skinut sa spiska' : 'Materijal je odbijen')}>
                            {poslati.veza ? 'Skini' : 'Odbij i obriši'}
                        </button>
                        <button type="button" disabled={radi} onClick={() => podesiPotvrdu(false)} className={SPOREDNO_DUGME}>Otkaži</button>
                    </div>
                </div>
            )}

            {otvoreno && poslati.smer && (
                <FormaObjave poslati={poslati} radi={radi} objavi={(podaci) => izvrsi(() => axios.post(`${adresa}/objavi`, podaci), 'Materijal je objavljen')} />
            )}
        </li>
    );
}

export default function AdminMaterijali() {
    const { poslati, tipoviMaterijala, brojPoslatihMaterijala } = usePage().props;
    const { podesiPodatke } = koristiGlobalniKontekst();
    const [stavke, podesiStavke] = useState(poslati);

    useEffect(() => {
        podesiPodatke((prethodni) => ({ ...prethodni, dostupniTipoviMaterijala: tipoviMaterijala }));
    }, [tipoviMaterijala]); // eslint-disable-line react-hooks/exhaustive-deps

    const ukloniSaSpiska = (id) => {
        podesiStavke((prethodne) => prethodne.filter((s) => s.id !== id));
        // Osvežava broj na stavci menija.
        router.reload({ only: ['brojPoslatihMaterijala'] });
    };

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1100px] flex-col gap-4 px-3 pt-4 pb-16 sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-ploca bg-akcija-objavi px-4 py-3 text-white sm:px-6 sm:py-4">
                        <h1 className="text-h1">Materijali na čekanju</h1>
                        <p className="text-sitno">Poslati bez verifikovanog naloga. Javni su tek kad ih odobriš.</p>
                    </div>

                    {stavke.length === 0 ? (
                        <p className="rounded-ploca bg-list p-4 font-bold sm:p-6">
                            {brojPoslatihMaterijala > 0 ? 'Ova grupa je obrađena. Osveži stranicu za sledeće.' : 'Ništa ne čeka odobrenje.'}
                        </p>
                    ) : (
                        <ul className="flex flex-col gap-3">
                            {stavke.map((s) => <Poslati key={s.id} poslati={s} ukloniSaSpiska={ukloniSaSpiska} />)}
                        </ul>
                    )}
                </main>
            </div>
        </div>
    );
}
