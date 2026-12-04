import { useId, useState } from "react";
import CustomSelect from "./Alati/CustomSelect";
import { koristiGlobalniKontekst } from "../Konteksti";
import { useMetapodaciMaterijala } from "../PomocniAlati/Hooks/useMetapodaciMaterijala";
import ServisMaterijala from "../PomocniAlati/Servisi/ServisMaterijala";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { router } from "@inertiajs/react";
import { objaviPromenuMaterijala } from "../PomocniAlati/dogadjajiMaterijala";

export default function DialogIzmenaMaterijala({ materijal, podesiPrikazDialoga }) {
    const { podaci } = koristiGlobalniKontekst();
    const smer = materijal.smer;

    // Compute initial year before the hook so we can pass it as an option
    const initialGodina = (() => {
        const year = materijal.godina;
        const maxYear = smer?.nivo_studija_id === 2 ? 2 : 3;
        if (!year || year < 1 || year > maxYear) return null;
        return { naziv: `${year}. Godina`, vrednost: year };
    })();

    const {
        dostupneSkolskeGodine,
        dostupneGodine,
        izabranaGodina, podesiIzabranugodinu,
        dostupniPredmeti, izabraniPredmet, podesiIzabraniPredmet, ucitavaPredmete,
        izabraniTip, podesiIzabraniTip,
        dostupniPodtipovi, izabraniPodtip, podesiIzabraniPodtip, ucitavaPodtipove,
        izabranaSkolskaGodina, podesiIzabranaSkolskaGodinu,
    } = useMetapodaciMaterijala(smer, {
        initialGodina,
        initialPredmetId: materijal.predmet_id,
        initialTipNaziv: materijal.tip,
        initialPodtipNaziv: materijal.podtip,
        initialSkolskaGodinaNaziv: materijal.skolska_godina,
    });

    const [naziv, podesiNaziv] = useState(materijal.naziv);
    const idNaziva = useId();
    const [sacuvavanje, podesiSacuvavanje] = useState(false);

    const mozeSnimiti = () =>
        naziv.trim() && izabranaGodina && izabraniPredmet?.predmet_id &&
        izabraniTip?.tip_materijala_id && izabraniPodtip?.podtip_materijala_id &&
        izabranaSkolskaGodina;

    const obradiIzmenu = async () => {
        if (!mozeSnimiti() || sacuvavanje) return;
        podesiSacuvavanje(true);
        try {
            const ok = await ServisMaterijala.azurirajMaterijal(materijal.materijal_id, {
                naziv: naziv.trim(),
                predmet_id: izabraniPredmet.predmet_id,
                podtipMaterijala: izabraniPodtip,
                skolskaGodina: izabranaSkolskaGodina.naziv,
            });
            if (ok) {
                prikaziToastNotifikaciju("Materijal uspešno ažuriran", TipToastNotifikacije.Uspesno);
                objaviPromenuMaterijala();
                router.reload();
                podesiPrikazDialoga(false);
            }
        } finally {
            podesiSacuvavanje(false);
        }
    };

    return (
        <div className="w-full space-y-4">
            <div className="rounded-polje border border-linija p-3">
                <p className="text-sitno font-bold text-tekst-2">Smer</p>
                <p className="font-bold">{smer?.naziv_smera}</p>
                <p className="text-sitno text-tekst-2">{materijal.departman} · {materijal.nivo_studija}</p>
            </div>

            <div className="flex flex-col gap-1.5">
                <label htmlFor={idNaziva} className="text-sitno font-bold">
                    Naziv materijala
                </label>
                <input
                    id={idNaziva}
                    type="text"
                    value={naziv}
                    onChange={e => podesiNaziv(e.target.value)}
                    className="h-11.5 w-full rounded-polje border border-linija-polja bg-list px-3 text-tekst"
                />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="w-full sm:w-44 sm:shrink-0">
                    <CustomSelect
                        klase="w-full"
                        opcije={dostupneGodine}
                        vrednost={izabranaGodina}
                        podesiSelektovaneOpcije={podesiIzabranugodinu}
                        labela="Godina studija"
                        obaveznoPolje
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <CustomSelect
                        klase="w-full"
                        opcije={dostupniPredmeti}
                        vrednost={izabraniPredmet}
                        podesiSelektovaneOpcije={podesiIzabraniPredmet}
                        labela="Predmet"
                        zakljucana={!izabranaGodina || ucitavaPredmete}
                        tooltipTekst="Izaberi godinu studija!"
                        obaveznoPolje
                    />
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 min-w-0">
                    <CustomSelect
                        klase="w-full"
                        opcije={podaci.dostupniTipoviMaterijala || []}
                        vrednost={izabraniTip}
                        podesiSelektovaneOpcije={podesiIzabraniTip}
                        labela="Tip materijala"
                        obaveznoPolje
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <CustomSelect
                        klase="w-full"
                        opcije={dostupniPodtipovi}
                        vrednost={izabraniPodtip}
                        podesiSelektovaneOpcije={podesiIzabraniPodtip}
                        labela="Podtip materijala"
                        zakljucana={!izabraniTip || ucitavaPodtipove}
                        tooltipTekst="Izaberi tip materijala!"
                        obaveznoPolje
                    />
                </div>
            </div>

            <CustomSelect
                klase="w-full"
                opcije={dostupneSkolskeGodine}
                vrednost={izabranaSkolskaGodina}
                podesiSelektovaneOpcije={podesiIzabranaSkolskaGodinu}
                labela="Akademska godina"
                obaveznoPolje
            />

            <div className="flex justify-end pt-1">
                <button
                    type="button"
                    onClick={obradiIzmenu}
                    disabled={!mozeSnimiti() || sacuvavanje}
                    className="min-h-12 cursor-pointer rounded-dugme bg-brend px-7 font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {sacuvavanje ? 'Čuvanje...' : 'Sačuvaj izmene'}
                </button>
            </div>
        </div>
    );
}
