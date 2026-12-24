import { useState } from "react";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import UnosKoda from "./Alati/UnosKoda";
import RucnaVerifikacija from "./RucnaVerifikacija";
import { GLAVNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";

/**
 * Unos sestocifrenog koda za verifikaciju mejl adrese.
 * Koristi se i u dijalogu za verifikaciju i na stranici profila.
 *
 * @param email            adresa na koju je kod poslat
 * @param naPonovnoSlanje  poziva se za "Pošalji novi kod"
 * @param naUspeh          prima novi status verifikacije
 */
export default function PotvrdaVerifikacijeKodom({ email, naPonovnoSlanje, naUspeh }) {
  const [kod, podesiKod] = useState("");
  const [greska, podesiGresku] = useState("");
  const [ucitava, podesiUcitava] = useState(false);
  const [salje, podesiSalje] = useState(false);

  const potvrdi = async (unetiKod = kod) => {
    if (unetiKod.length !== 6 || ucitava) return;
    podesiUcitava(true);
    podesiGresku("");
    try {
      const noviStatus = await ServisKorisnika.potvrdiVerifikaciju(email, unetiKod);
      podesiKod("");
      prikaziToastNotifikaciju("Mejl adresa je verifikovana!", TipToastNotifikacije.Uspesno);
      naUspeh?.(noviStatus);
    } catch (err) {
      podesiGresku(err.response?.data?.message ?? "Kod nije tačan.");
      podesiKod("");
    } finally {
      podesiUcitava(false);
    }
  };

  const ponoviSlanje = async () => {
    podesiGresku("");
    podesiKod("");
    podesiSalje(true);
    try {
      await naPonovnoSlanje?.();
    } finally {
      podesiSalje(false);
    }
  };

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
        naPotvrdu={potvrdi}
      />

      {greska && <p role="alert" className="text-sitno font-bold text-greska">{greska}</p>}

      <button
        type="button"
        onClick={() => potvrdi()}
        disabled={ucitava || kod.length !== 6}
        className={GLAVNO_DUGME}
      >
        {ucitava ? "Provera..." : "Potvrdi kod"}
      </button>
      <button type="button" onClick={ponoviSlanje} disabled={ucitava || salje} className={`${TEKST_DUGME} self-start`}>
        {salje ? "Slanje..." : "Pošalji novi kod"}
      </button>

      <RucnaVerifikacija email={email} />
    </div>
  );
}
