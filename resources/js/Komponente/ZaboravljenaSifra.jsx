import { useId, useState } from "react";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import PromenaSifreKodom from "./PromenaSifreKodom";
import RucniResetSifre from "./RucniResetSifre";
import { KLASE_POLJA, GLAVNO_DUGME, SPOREDNO_DUGME } from "../PomocniAlati/klaseFormi";

export default function ZaboravljenaSifra({ nazad, podesiPrikaziDialog }) {
  const [email, podesiEmail] = useState("");
  const [kodPoslat, podesiKodPoslat] = useState(false);
  const [ucitava, podesiUcitava] = useState(false);
  const [sifraPromenjena, podesiSifraPromenjena] = useState(false);
  const idEmaila = useId();

  const posaljiKod = async (e) => {
    e?.preventDefault();
    podesiUcitava(true);
    try {
      await ServisKorisnika.zatraziResetSifre(email);
      podesiKodPoslat(true);
    } catch {
      // Servis je vec prikazao toast sa razlogom.
    } finally {
      podesiUcitava(false);
    }
  };

  const okvir = "flex w-full flex-col gap-3 sm:w-96";

  if (kodPoslat) {
    return (
      <div className={okvir}>
        <h3 className="text-h3">Unesite kod</h3>

        <PromenaSifreKodom email={email} naPonovnoSlanje={posaljiKod} naZavrsetak={() => podesiSifraPromenjena(true)} />

        {!sifraPromenjena && <RucniResetSifre email={email} />}

        <button type="button" className={SPOREDNO_DUGME} onClick={() => podesiPrikaziDialog(false)}>
          Zatvori
        </button>
      </div>
    );
  }

  return (
    <div className={okvir}>
      <p>Unesite vaš email i poslaćemo vam šestocifreni kod za resetovanje šifre.</p>
      <form onSubmit={posaljiKod} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idEmaila} className="text-sitno font-bold">Email</label>
          <input
            id={idEmaila}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => podesiEmail(e.target.value)}
            className={KLASE_POLJA}
            required
            disabled={ucitava}
          />
        </div>
        <button type="submit" disabled={ucitava} className={GLAVNO_DUGME}>
          {ucitava ? "Slanje..." : "Pošalji kod"}
        </button>
      </form>
      <button type="button" className={SPOREDNO_DUGME} onClick={nazad}>
        Nazad
      </button>
    </div>
  );
}
