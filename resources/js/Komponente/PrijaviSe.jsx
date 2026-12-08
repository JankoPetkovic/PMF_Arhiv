import { useId, useState } from "react";
import { FaRegEye, FaRegEyeSlash } from "react-icons/fa";
import axios from "axios";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { objaviPromenuMaterijala } from "../PomocniAlati/dogadjajiMaterijala";
import { router } from "@inertiajs/react";
import { KLASE_POLJA, GLAVNO_DUGME, SPOREDNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";
import NovaSifraPosleOdobrenja from "./NovaSifraPosleOdobrenja";


export default function PrijaviSe({otvoriRegistraciju, podesiPrikaziDialog, otvoriResetSifre}) {
  const [podaci, podesiPodatke] = useState({
    email: "",
    sifra: ""
  })
  const [prikaziSifru, podesiPrikazivanjeSifre] = useState(false);
  // Administrator je odobrio reset: umesto prijave se postavlja nova šifra.
  const [novaSifra, podesiNovuSifru] = useState(false);
  const id = useId();
  const natpisOka = prikaziSifru ? "Sakrij šifru" : "Prikaži šifru";

  const prijavljen = (korisnik) => {
    podesiPrikaziDialog(false)
    prikaziToastNotifikaciju("Dobrodošao/la - " + korisnik.ime, TipToastNotifikacije.Uspesno)
    router.reload();
    objaviPromenuMaterijala();
  };

  const obradiPrijavljivanje = async (e) => {
    e.preventDefault();
    try{
      const odgovor = await axios.post('/prijava',{
        email: podaci.email,
        sifra: podaci.sifra,
      }, { withCredentials: true })
      if (odgovor.data?.potrebnaNovaSifra) {
        podesiNovuSifru(true);
        return;
      }
      prijavljen(odgovor.data);
    } catch(greska){
      if (greska.response?.status === 401) {
        prikaziToastNotifikaciju("Neispravan email ili lozinka", TipToastNotifikacije.Greska)
      } else {
        console.error(greska);
        prikaziToastNotifikaciju("Greska pri prijavi", TipToastNotifikacije.Greska)
      }
    }
  };


  if (novaSifra) {
    return (
      <div className="flex w-full flex-col gap-3 sm:w-96">
        <NovaSifraPosleOdobrenja
          email={podaci.email}
          naUspeh={prijavljen}
          nazad={() => podesiNovuSifru(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-3 sm:w-96">
      <form onSubmit={obradiPrijavljivanje} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-email`} className="text-sitno font-bold">Email</label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="username"
            value={podaci.email}
            onChange={(e) => podesiPodatke({ ...podaci, email: e.target.value })}
            className={KLASE_POLJA}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-sifra`} className="text-sitno font-bold">Šifra</label>
          <div className="relative">
            <input
              id={`${id}-sifra`}
              type={prikaziSifru ? "text" : "password"}
              autoComplete="current-password"
              value={podaci.sifra}
              onChange={(e) => podesiPodatke({ ...podaci, sifra: e.target.value })}
              className={`${KLASE_POLJA} pr-12`}
              required
            />
            <button
              type="button"
              className="absolute top-1/2 right-0 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-tekst-2"
              onClick={() => podesiPrikazivanjeSifre(!prikaziSifru)}
              aria-label={natpisOka}
              title={natpisOka}
            >
              {prikaziSifru ? <FaRegEye size={20} aria-hidden="true" /> : <FaRegEyeSlash size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <button type="button" className={`${TEKST_DUGME} self-end`} onClick={otvoriResetSifre}>
          Zaboravili ste šifru?
        </button>

        <button type="submit" className={GLAVNO_DUGME}>
          Prijavi se
        </button>
      </form>

      <button type="button" className={SPOREDNO_DUGME} onClick={() => otvoriRegistraciju()}>
        Registruj se
      </button>
    </div>
  );
}
