import { useState } from "react";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import UnosKoda from "./Alati/UnosKoda";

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
    await naPonovnoSlanje?.();
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-gray-600">
        Poslali smo šestocifreni kod na <strong>{email}</strong>. Kod važi 15 minuta.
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

      {greska && <p className="text-red-600 text-sm">{greska}</p>}

      <div className="flex gap-2 items-center">
        <button
          onClick={() => potvrdi()}
          disabled={ucitava || kod.length !== 6}
          className="flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition-colors cursor-pointer disabled:opacity-60"
        >
          {ucitava ? "Provera..." : "Potvrdi kod"}
        </button>
        <button
          onClick={ponoviSlanje}
          disabled={ucitava}
          className="text-blue-600 text-sm px-3 hover:underline cursor-pointer disabled:opacity-60"
        >
          Pošalji novi kod
        </button>
      </div>
    </div>
  );
}
