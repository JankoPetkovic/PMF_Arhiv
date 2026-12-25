import { useEffect, useState } from "react";
import axios from "axios";
import InputPoljeSaGreskom from "../Komponente/Alati/InputPoljeSaGreskom";
import CustomSelect from "../Komponente/Alati/CustomSelect";
import ServisSmerova from "../PomocniAlati/Servisi/ServisSmerova";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { router } from "@inertiajs/react";
import { GLAVNO_DUGME } from "../PomocniAlati/klaseFormi";

export default function Registracija({podesiPrikaziDialog}) {
  const [podaci, podesiPodatke] = useState({
    ime: "",
    prezime: "",
    email: "",
    smerovi: [],
    sifra: "",
    sifra_potvrda: "",
  });

  const [dostupniSmerovi, podesiDostupneSmerove] = useState([]);
  const [greske, podesiGreske] = useState({});
  const [procesuiranje, podesiProcesuiranje] = useState(false);

  useEffect(() => {
    ServisSmerova.vratiSmerove({ kolonaSortiranja: 'nivo_studija_id' })
      .then(podesiDostupneSmerove)
      .catch(() => {}); // Servis je vec prikazao gresku.
  }, []);

  const obradiRegistraciju = async (e) => {
    e.preventDefault();
    podesiProcesuiranje(true);
    podesiGreske({});

    if (podaci.sifra !== podaci.sifra_potvrda) {
      podesiGreske({
      sifra_potvrda: "Šifre se ne podudaraju.",
      });
      podesiProcesuiranje(false);
      return;
    }

    if(!podaci.email.endsWith("@" + import.meta.env.VITE_STUDENTSKI_EMAIL)){
      alert("Email mora biti studentski (" + import.meta.env.VITE_STUDENTSKI_EMAIL + ")");
      podesiProcesuiranje(false);
      return;
    }

    
    try {

      // TODO u servis da se ubaci
      const odgovor = await axios.post("/korisnik", {
        ime: podaci.ime,
        prezime: podaci.prezime,
        email: podaci.email,
        sifra: podaci.sifra,
        sifra_potvrda: podaci.sifra_potvrda,
        smerovi: podaci.smerovi.map((smer) => smer.smer_id),
      });


      podesiPodatke({
        ime: "",
        prezime: "",
        email: "",
        smerovi: [],
        sifra: "",
        sifra_potvrda: "",
      });

      podesiPrikaziDialog?.(false) // nema ga kad je registracija otvorena kao stranica
      prikaziToastNotifikaciju('Korisnik uspešno registrovan', TipToastNotifikacije.Info);
      router.visit('/korisnik/' + odgovor.data.korisnik_id)
    } catch (error) {
      podesiProcesuiranje(false);
      if (error.response && error.response.status === 422) {
        podesiGreske(error.response.data.errors);
      } else {
        console.error(error);
        prikaziToastNotifikaciju('Greška pri registraciji korisnika', TipToastNotifikacije.Greska);
      }
    } finally {
      podesiProcesuiranje(false);
    }
  };

  return (
    <form noValidate onSubmit={obradiRegistraciju} className="flex w-full flex-col gap-3.5 sm:w-[30rem]">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <InputPoljeSaGreskom
          labela="Ime"
          vrednost={podaci.ime}
          obradiPromenu={(e) => podesiPodatke({ ...podaci, ime: e.target.value })}
          greska={greske.ime}
        />

        <InputPoljeSaGreskom
          labela="Prezime"
          vrednost={podaci.prezime}
          obradiPromenu={(e) => podesiPodatke({ ...podaci, prezime: e.target.value })}
          greska={greske.prezime}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <CustomSelect
          klase="w-full"
          labela="Smer"
          viseOpcija={true}
          brojIzabranihOpcija={3}
          opcije={dostupniSmerovi}
          vrednost={podaci.smerovi}
          podesiSelektovaneOpcije={(smerovi) => podesiPodatke({ ...podaci, smerovi })}
          imeOpcije="naziv_smera"
          nazivPlus="nivo_studija"
        />
        {greske.smerovi && <p role="alert" className="text-sitno font-bold text-greska">Izaberite smer.</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <InputPoljeSaGreskom
          labela="Email"
          vrednost={podaci.email}
          obradiPromenu={(e) => podesiPodatke({ ...podaci, email: e.target.value })}
          greska={greske.email}
          tipPolja="studentski_email"
        />
        <p className="text-sitno text-tekst-2">
          Samo adrese koje se završavaju na @{import.meta.env.VITE_STUDENTSKI_EMAIL}.
        </p>
      </div>

      <InputPoljeSaGreskom
        labela="Šifra"
        vrednost={podaci.sifra}
        obradiPromenu={(e) => podesiPodatke({ ...podaci, sifra: e.target.value })}
        greska={greske.sifra}
        tipPolja="sifra"
      />

      <InputPoljeSaGreskom
        labela="Potvrdi lozinku"
        vrednost={podaci.sifra_potvrda}
        obradiPromenu={(e) => podesiPodatke({ ...podaci, sifra_potvrda: e.target.value })}
        greska={greske.sifra_potvrda}
        tipPolja="potvrda_sifre"
      />

      <p className="text-sitno text-tekst-2">
        Registracijom prihvatate <a className="font-bold underline" href="/pravila#uslovi" target="_blank" rel="noopener noreferrer">Uslove korišćenja</a> i <a className="font-bold underline" href="/pravila#privatnost" target="_blank" rel="noopener noreferrer">Politiku privatnosti</a>.
      </p>

      <button type="submit" disabled={procesuiranje} aria-busy={procesuiranje} className={GLAVNO_DUGME}>
        {procesuiranje ? "Registrujem..." : "Registruj se"}
      </button>
    </form>
  );
}
