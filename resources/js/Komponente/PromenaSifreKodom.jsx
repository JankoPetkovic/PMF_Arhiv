import { useState } from "react";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import InputPoljeSaGreskom from "./Alati/InputPoljeSaGreskom";
import UnosKoda from "./Alati/UnosKoda";
import { GLAVNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";

const KORAK = { KOD: "kod", SIFRA: "sifra", GOTOVO: "gotovo" };

const prvaGreskaSifre = (sifra) => {
  if (sifra.length < 8) return "Šifra mora imati najmanje 8 karaktera.";
  if (!/[A-Z]/.test(sifra)) return "Šifra mora sadržati najmanje jedno veliko slovo.";
  if (!/[a-z]/.test(sifra)) return "Šifra mora sadržati najmanje jedno malo slovo.";
  if (!/[0-9]/.test(sifra)) return "Šifra mora sadržati najmanje jedan broj.";
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(sifra)) return "Šifra mora sadržati najmanje jedan specijalni znak.";
  return null;
};

/**
 * Unos koda iz mejla, pa postavljanje nove sifre.
 * Koristi se i u dijalogu "Zaboravljena šifra" i na stranici profila.
 *
 * @param email        adresa na koju je kod poslat
 * @param naPonovnoSlanje  poziva se za "Pošalji novi kod"
 * @param naZavrsetak  opciono, poziva se kada je sifra promenjena
 */
export default function PromenaSifreKodom({ email, naPonovnoSlanje, naZavrsetak }) {
  const [korak, podesiKorak] = useState(KORAK.KOD);
  const [kod, podesiKod] = useState("");
  const [token, podesiToken] = useState("");
  const [sifra, podesiSifru] = useState("");
  const [sifraPotvrda, podesiSifruPotvrdu] = useState("");
  const [greska, podesiGresku] = useState("");
  const [ucitava, podesiUcitava] = useState(false);

  const potvrdiKod = async (unetiKod = kod) => {
    if (unetiKod.length !== 6 || ucitava) return;
    podesiUcitava(true);
    podesiGresku("");
    try {
      podesiToken(await ServisKorisnika.potvrdiKodZaReset(email, unetiKod));
      podesiKorak(KORAK.SIFRA);
    } catch (err) {
      podesiGresku(err.response?.data?.message ?? "Kod nije tačan.");
      podesiKod("");
    } finally {
      podesiUcitava(false);
    }
  };

  const sacuvajSifru = async (e) => {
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
      await ServisKorisnika.postaviNovuSifru(email, token, sifra, sifraPotvrda);
      prikaziToastNotifikaciju("Šifra je uspešno promenjena.", TipToastNotifikacije.Uspesno);
      podesiKorak(KORAK.GOTOVO);
      naZavrsetak?.();
    } catch (err) {
      podesiGresku(err.response?.data?.message ?? "Greška pri resetovanju šifre.");
    } finally {
      podesiUcitava(false);
    }
  };

  const ponoviSlanje = async () => {
    podesiGresku("");
    podesiKod("");
    await naPonovnoSlanje?.();
  };

  if (korak === KORAK.GOTOVO) {
    return (
      <div role="status" className="rounded-pregrada border-2 border-uspeh p-4 text-center">
        <p className="font-bold text-uspeh">Šifra je promenjena</p>
        <p className="mt-1 text-sitno">Od sada se prijavljujete novom šifrom.</p>
      </div>
    );
  }

  if (korak === KORAK.SIFRA) {
    return (
      <form onSubmit={sacuvajSifru} className="flex flex-col gap-3.5">
        <p className="text-sitno text-tekst-2">
          Kod je potvrđen. Unesite novu šifru za <strong className="break-words text-tekst">{email}</strong>.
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
          {ucitava ? "Čuvanje..." : "Sačuvaj šifru"}
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sitno text-tekst-2">
        Poslali smo šestocifreni kod na <strong className="break-words text-tekst">{email}</strong>. Kod važi 15 minuta.
        Ako ga nema u prijemnom sandučetu, proverite i Junk folder.
      </p>

      <UnosKoda
        vrednost={kod}
        podesiVrednost={(v) => {
          podesiKod(v);
          podesiGresku("");
        }}
        onemoguceno={ucitava}
        naPotvrdu={potvrdiKod}
      />

      {greska && <p role="alert" className="text-sitno font-bold text-greska">{greska}</p>}

      <button
        type="button"
        onClick={() => potvrdiKod()}
        disabled={ucitava || kod.length !== 6}
        className={GLAVNO_DUGME}
      >
        {ucitava ? "Provera..." : "Potvrdi kod"}
      </button>

      <button type="button" className={`${TEKST_DUGME} self-start`} onClick={ponoviSlanje} disabled={ucitava}>
        Pošalji novi kod
      </button>
    </div>
  );
}
