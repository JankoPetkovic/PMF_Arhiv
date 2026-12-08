import { useState } from "react";
import { router, usePage } from "@inertiajs/react";
import axios from "axios";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { IVICNO_DUGME } from "../PomocniAlati/klaseFormi";
import { datumPrikaz } from "../PomocniAlati/format";

/**
 * Kada kod ne stiže mejlom (npr. završi u karantinu fakultetskog servera),
 * prijavljeni korisnik šalje zahtev, a administrator ga odobrava.
 * Prikazuje se samo za sopstvenu adresu prijavljenog korisnika.
 *
 * @param email  adresa koja se verifikuje
 */
export default function RucnaVerifikacija({ email }) {
    const { ulogovanKorisnik } = usePage().props;
    const [zatrazeno, podesiZatrazeno] = useState(null);
    const [salje, podesiSalje] = useState(false);

    if (!ulogovanKorisnik || ulogovanKorisnik.korisnicki_email !== email) return null;

    const datumZahteva = zatrazeno ?? ulogovanKorisnik.rucna_verifikacija_zatrazena;

    const zatrazi = async () => {
        podesiSalje(true);
        try {
            const odgovor = await axios.post('/verifikacija/rucno');
            podesiZatrazeno(odgovor.data.rucna_verifikacija_zatrazena);
            prikaziToastNotifikaciju(odgovor.data.message, TipToastNotifikacije.Uspesno);
            router.reload({ only: ['ulogovanKorisnik'] });
        } catch (greska) {
            prikaziToastNotifikaciju(
                greska.response?.data?.message ?? "Zahtev nije poslat. Pokušajte ponovo.",
                TipToastNotifikacije.Greska
            );
        } finally {
            podesiSalje(false);
        }
    };

    if (datumZahteva) {
        return (
            <p role="status" className="rounded-pregrada border-2 border-linija-polja px-3.5 py-3 text-sitno">
                <strong>Zahtev za ručnu verifikaciju je poslat</strong> ({datumPrikaz(datumZahteva)}).
                Administrator će proveriti podatke i verifikovati nalog, bez unosa koda.
            </p>
        );
    }

    return (
        <div className="flex flex-col items-start gap-2 border-t border-linija pt-3">
            <p className="text-sitno text-tekst-2">
                Kod ne stiže ni posle nekoliko minuta? Zatražite ručnu verifikaciju, a administrator
                će proveriti ime, prezime i broj indeksa sa Vašeg naloga.
            </p>
            <button type="button" onClick={zatrazi} disabled={salje} className={IVICNO_DUGME}>
                {salje ? "Slanje..." : "Zatraži ručnu verifikaciju"}
            </button>
        </div>
    );
}
