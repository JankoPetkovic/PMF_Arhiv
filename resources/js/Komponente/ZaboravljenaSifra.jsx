import { useState } from "react";
import ServisKorisnika from "../PomocniAlati/Servisi/ServisKorisnika";
import PromenaSifreKodom from "./PromenaSifreKodom";

export default function ZaboravljenaSifra({ nazad, podesiPrikaziDialog }) {
  const [email, podesiEmail] = useState("");
  const [kodPoslat, podesiKodPoslat] = useState(false);
  const [ucitava, podesiUcitava] = useState(false);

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

  const okvir = "bg-white p-8 rounded-lg shadow-md w-full max-w-sm";
  const dugmePlavo =
    "w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors cursor-pointer disabled:opacity-60";
  const dugmeSivo =
    "w-full bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer";

  if (kodPoslat) {
    return (
      <div className={okvir}>
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Unesite kod</h2>

        <PromenaSifreKodom email={email} naPonovnoSlanje={posaljiKod} />

        <button className={`${dugmeSivo} mt-3`} onClick={() => podesiPrikaziDialog(false)}>
          Zatvori
        </button>
      </div>
    );
  }

  return (
    <div className={okvir}>
      <h2 className="text-xl font-semibold mb-1 text-gray-800">Zaboravili ste šifru?</h2>
      <p className="text-gray-500 text-sm mb-5">
        Unesite vaš email i poslaćemo vam šestocifreni kod za resetovanje šifre.
      </p>
      <form onSubmit={posaljiKod}>
        <div className="mb-5">
          <label className="block text-gray-700 mb-2">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => podesiEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring focus:border-blue-300"
            required
            disabled={ucitava}
          />
        </div>
        <button type="submit" disabled={ucitava} className={`${dugmePlavo} mb-3`}>
          {ucitava ? "Slanje..." : "Pošalji kod"}
        </button>
      </form>
      <button className={dugmeSivo} onClick={nazad}>
        Nazad
      </button>
    </div>
  );
}
