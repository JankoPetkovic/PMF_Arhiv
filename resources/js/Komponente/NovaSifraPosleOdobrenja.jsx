import { useState } from "react";
import axios from "axios";
import InputPoljeSaGreskom from "./Alati/InputPoljeSaGreskom";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { prvaGreskaSifre } from "../PomocniAlati/pravilaSifre";
import { GLAVNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";

/**
 * Administrator je odobrio reset šifre: pri prijavi se umesto stare šifre
 * postavlja nova, pa je korisnik odmah prijavljen.
 *
 * @param email    nalog za koji je reset odobren
 * @param naUspeh  prima podatke prijavljenog korisnika
 * @param nazad    povratak na obične podatke za prijavu
 */
export default function NovaSifraPosleOdobrenja({ email, naUspeh, nazad }) {
  const [sifra, podesiSifru] = useState("");
  const [sifraPotvrda, podesiSifruPotvrdu] = useState("");
  const [greska, podesiGresku] = useState("");
  const [ucitava, podesiUcitava] = useState(false);

  const sacuvaj = async (e) => {
    e.preventDefault();

    const greskaSifre = prvaGreskaSifre(sifra);
    if (greskaSifre) {
      prikaziToastNotifikaciju(greskaSifre, TipToastNotifikacije.Greska);
      return;
    }
    if (sifra !== sifraPotvrda) {
      podesiGresku("Šifre se ne podudaraju.");
      return;
    }

    podesiUcitava(true);
    podesiGresku("");
    try {
      const odgovor = await axios.post("/reset-sifre/rucno/nova", {
        email,
        sifra,
        sifra_potvrda: sifraPotvrda,
      });
      naUspeh(odgovor.data);
    } catch (err) {
      podesiGresku(err.response?.data?.message ?? "Greška pri čuvanju šifre.");
    } finally {
      podesiUcitava(false);
    }
  };

  return (
    <form onSubmit={sacuvaj} className="flex flex-col gap-3.5">
      <p role="status" className="rounded-pregrada border-2 border-uspeh px-3.5 py-3 text-sitno">
        <strong>Administrator je odobrio reset šifre</strong> za{" "}
        <strong className="break-words">{email}</strong>. Postavite novu šifru i bićete prijavljeni.
      </p>
      <InputPoljeSaGreskom
        labela="Nova šifra"
        vrednost={sifra}
        obradiPromenu={(e) => podesiSifru(e.target.value)}
        tipPolja="sifra"
      />
      <InputPoljeSaGreskom
        labela="Potvrda šifre"
        vrednost={sifraPotvrda}
        obradiPromenu={(e) => podesiSifruPotvrdu(e.target.value)}
        greska={greska || undefined}
        tipPolja="potvrda_sifre"
      />
      <button type="submit" disabled={ucitava} className={GLAVNO_DUGME}>
        {ucitava ? "Čuvanje..." : "Sačuvaj šifru i prijavi se"}
      </button>
      <button type="button" onClick={nazad} disabled={ucitava} className={`${TEKST_DUGME} self-start`}>
        Nazad na prijavu
      </button>
    </form>
  );
}
