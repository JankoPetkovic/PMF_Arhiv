import { useState } from "react";
import axios from "axios";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { IVICNO_DUGME } from "../PomocniAlati/klaseFormi";

/**
 * Kod za reset ne stiže mejlom: zahtev ide administratoru. Kada ga odobri,
 * korisnik pri sledećoj prijavi iz ovog pregledača postavlja novu šifru.
 *
 * @param email  adresa naloga
 */
export default function RucniResetSifre({ email }) {
  const [poslato, podesiPoslato] = useState(false);
  const [salje, podesiSalje] = useState(false);

  const zatrazi = async () => {
    podesiSalje(true);
    try {
      await axios.post("/reset-sifre/rucno", { email });
      podesiPoslato(true);
    } catch (greska) {
      prikaziToastNotifikaciju(
        greska.response?.data?.message ?? "Zahtev nije poslat. Pokušajte ponovo.",
        TipToastNotifikacije.Greska
      );
    } finally {
      podesiSalje(false);
    }
  };

  if (poslato) {
    return (
      <p role="status" className="rounded-pregrada border-2 border-linija-polja px-3.5 py-3 text-sitno">
        <strong>Zahtev je poslat administratoru.</strong> Kada ga odobri, prijavite se svojim mejlom sa ovog
        uređaja i iz ovog pregledača: umesto stare šifre tražiće se nova. Odobrenje važi 7 dana.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2 border-t border-linija pt-3">
      <p className="text-sitno text-tekst-2">
        Kod ne stiže ni posle nekoliko minuta? Zatražite reset od administratora. Posle odobrenja novu šifru
        postavljate pri prijavi, sa ovog uređaja.
      </p>
      <button type="button" onClick={zatrazi} disabled={salje} className={IVICNO_DUGME}>
        {salje ? "Slanje..." : "Zatraži reset od administratora"}
      </button>
    </div>
  );
}
