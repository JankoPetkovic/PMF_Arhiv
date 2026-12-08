import { useState } from "react";
import axios from "axios";
import { Link } from "@inertiajs/react";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { KLASE_POLJA, SPOREDNO_DUGME } from "../PomocniAlati/klaseFormi";

// Korisnik briše svoj nalog uz potvrdu lozinkom (DELETE /nalog).
export default function BrisanjeNaloga() {
    const [otvoreno, podesiOtvoreno] = useState(false);
    const [sifra, podesiSifru] = useState('');
    const [greska, podesiGresku] = useState('');
    const [brise, podesiBrise] = useState(false);

    const obrisi = async (e) => {
        e.preventDefault();
        podesiGresku('');
        podesiBrise(true);
        try {
            await axios.delete('/nalog', { data: { sifra } });
            prikaziToastNotifikaciju("Nalog je obrisan.", TipToastNotifikacije.Uspesno);
            // Pun prelaz, da se osveži sesija posle odjave.
            setTimeout(() => { window.location.href = '/'; }, 800);
        } catch (izuzetak) {
            podesiGresku(izuzetak.response?.data?.errors?.sifra?.[0] ?? 'Brisanje nije uspelo. Pokušajte ponovo.');
            podesiBrise(false);
        }
    };

    return (
        <section aria-labelledby="naslov-brisanja" className="flex flex-col gap-3 border-t border-linija pt-4">
            <h2 id="naslov-brisanja" className="text-h3 font-extrabold">Brisanje naloga</h2>
            {!otvoreno ? (
                <>
                    <p className="text-sitno text-tekst-2">Brišu se vaši lični podaci, komentari i prijave problema. Ovo se ne može poništiti.</p>
                    <button type="button" onClick={() => podesiOtvoreno(true)} className={`${SPOREDNO_DUGME} border-brend text-brend`}>
                        Obriši nalog
                    </button>
                </>
            ) : (
                <form onSubmit={obrisi} className="flex flex-col gap-3 rounded-polje border-2 border-brend p-3">
                    <p className="font-bold">Da li ste sigurni?</p>
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-sitno">
                        <li>Brišu se ime, prezime, broj indeksa, mejl, smerovi, predmeti, komentari, prijave problema i dnevnik radnji.</li>
                        <li>Materijali koje ste objavili ostaju u arhivu, bez vašeg imena i mejla.</li>
                        <li>Ocene ostaju u proseku, bez veze sa vama.</li>
                    </ul>
                    <p className="text-sitno">
                        Više u delu <Link href="/pravila#brisanje" className="font-bold underline">Brisanje naloga</Link>.
                    </p>
                    <label className="flex flex-col gap-1">
                        <span className="text-sitno font-bold">Lozinka za potvrdu</span>
                        <input
                            type="password"
                            autoComplete="current-password"
                            required
                            value={sifra}
                            onChange={(e) => podesiSifru(e.target.value)}
                            aria-invalid={greska ? true : undefined}
                            aria-describedby={greska ? 'greska-brisanja' : undefined}
                            className={KLASE_POLJA}
                        />
                        {greska && <span id="greska-brisanja" role="alert" className="text-sitno font-bold text-brend">{greska}</span>}
                    </label>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="submit"
                            disabled={brise || !sifra}
                            className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-dugme bg-brend px-5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {brise ? 'Brisanje...' : 'Trajno obriši nalog'}
                        </button>
                        <button
                            type="button"
                            onClick={() => { podesiOtvoreno(false); podesiSifru(''); podesiGresku(''); }}
                            className={SPOREDNO_DUGME}
                        >
                            Odustani
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}
