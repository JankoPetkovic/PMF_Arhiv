import { useState } from "react";
import { usePage, router } from "@inertiajs/react";
import axios from "axios";
import Navbar from "../Komponente/Alati/Navbar";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { KLASE_POLJA, GLAVNO_DUGME, SPOREDNO_DUGME, IVICNO_DUGME } from "../PomocniAlati/klaseFormi";
import { datumPrikaz } from "../PomocniAlati/format";

// Na telefonu se svaki red tabele prikazuje kao zaseban blok.
const CELIJA = 'px-3 py-2 align-middle max-sm:block max-sm:px-0 max-sm:py-1';
const ZAGLAVLJE_KOLONE = 'border-b-2 border-tekst px-3 py-2 text-left text-sitno text-tekst-2';

/**
 * Zahtevi korisnika kojima kod nije stigao mejlom (ručna verifikacija ili
 * reset šifre). Admin proverava ime, mejl i broj indeksa, pa odobrava ili odbija.
 *
 * @param putanja         adresa za odobravanje (POST) i odbijanje (DELETE) zahteva
 * @param porukaOdobreno  tekst obaveštenja posle odobravanja
 */
function ListaZahteva({ pocetniZahtevi, idNaslova, naslov, opis, putanja, porukaOdobreno }) {
    const [zahtevi, podesiZahteve] = useState(pocetniZahtevi);
    const [obradjujeId, podesiObradjujeId] = useState(null);

    if (zahtevi.length === 0) return null;

    const obradi = async (zahtev, odobri) => {
        podesiObradjujeId(zahtev.korisnik_id);
        try {
            const adresa = putanja(zahtev.korisnik_id);
            await (odobri ? axios.post(adresa) : axios.delete(adresa));
            podesiZahteve((prethodni) => prethodni.filter((z) => z.korisnik_id !== zahtev.korisnik_id));
            prikaziToastNotifikaciju(
                odobri ? porukaOdobreno(zahtev) : "Zahtev je odbijen",
                TipToastNotifikacije.Uspesno
            );
            // Osvežava broj na stavci menija.
            router.reload({ only: ['brojZahteva'] });
        } catch (greska) {
            prikaziToastNotifikaciju(greska.response?.data?.message || "Greška pri obradi zahteva", TipToastNotifikacije.Greska);
        } finally {
            podesiObradjujeId(null);
        }
    };

    return (
        <section aria-labelledby={idNaslova} className="flex flex-col gap-3 rounded-ploca border-2 border-brend bg-list p-4 sm:p-6">
            <div>
                <h2 id={idNaslova} className="text-h2">
                    {naslov} <span className="tabular-nums text-tekst-2">({zahtevi.length})</span>
                </h2>
                <p className="text-sitno text-tekst-2">{opis}</p>
            </div>

            <ul className="flex flex-col">
                {zahtevi.map((z) => {
                    const obradjuje = obradjujeId === z.korisnik_id;
                    return (
                        <li key={z.korisnik_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-linija py-3 first:border-t-0">
                            <div className="min-w-0 flex-1 basis-60 break-words [overflow-wrap:anywhere]">
                                <span className="block font-bold">{z.ime} {z.prezime}</span>
                                <span className="block text-sitno text-tekst-2">{z.email}</span>
                                <span className="block text-sitno text-tekst-2">
                                    Indeks: <span className="tabular-nums text-tekst">{z.broj_indeksa || '—'}</span>
                                    {' · '}zatraženo {datumPrikaz(z.zatrazeno)}
                                </span>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => obradi(z, true)}
                                    disabled={obradjuje}
                                    aria-label={`Odobri: ${naslov}, ${z.ime} ${z.prezime}`}
                                    className={GLAVNO_DUGME}
                                >
                                    Odobri
                                </button>
                                <button
                                    type="button"
                                    onClick={() => obradi(z, false)}
                                    disabled={obradjuje}
                                    aria-label={`Odbij: ${naslov}, ${z.ime} ${z.prezime}`}
                                    className={SPOREDNO_DUGME}
                                >
                                    Odbij
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default function AdminKorisnici() {
    const { korisnici = [], uloge = [], pretraga = "", zahteviVerifikacije = [], zahteviResetaSifre = [] } = usePage().props;

    const [unosPretrage, podesiUnosPretrage] = useState(pretraga);
    const [redovi, podesiRedove] = useState(korisnici);
    const [cuvaId, podesiCuvaId] = useState(null);
    // Izabrana uloga koja čeka potvrdu: { korisnikId, ulogaId }
    const [zaPotvrdu, podesiZaPotvrdu] = useState(null);

    const pretrazi = (dogadjaj) => {
        dogadjaj?.preventDefault();
        router.get('/admin/korisnici', { pretraga: unosPretrage }, { preserveState: false, replace: true });
    };

    const obrisiPretragu = () => {
        router.get('/admin/korisnici', {}, { preserveState: false, replace: true });
    };

    const promeniUlogu = async (korisnikId, novaUlogaId) => {
        const idBroj = parseInt(novaUlogaId, 10);
        podesiCuvaId(korisnikId);
        try {
            const odgovor = await axios.patch(`/admin/korisnici/${korisnikId}/uloga`, {
                tip_uloge_korisnika_id: idBroj,
            });
            podesiRedove((prev) => prev.map((k) =>
                k.korisnik_id === korisnikId
                    ? { ...k, uloga_id: idBroj, uloga: odgovor.data?.uloga ?? k.uloga }
                    : k
            ));
            prikaziToastNotifikaciju("Uloga ažurirana", TipToastNotifikacije.Uspesno);
        } catch (greska) {
            const poruka = greska.response?.data?.message || "Greška pri promeni uloge";
            prikaziToastNotifikaciju(poruka, TipToastNotifikacije.Greska);
        } finally {
            podesiCuvaId(null);
        }
    };

    const izaberiUlogu = (korisnik, vrednost) => {
        const ulogaId = parseInt(vrednost, 10);
        podesiZaPotvrdu(ulogaId === korisnik.uloga_id ? null : { korisnikId: korisnik.korisnik_id, ulogaId });
    };

    const potvrdiUlogu = () => {
        const { korisnikId, ulogaId } = zaPotvrdu;
        podesiZaPotvrdu(null);
        promeniUlogu(korisnikId, ulogaId);
    };

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1100px] flex-col gap-4 px-3 pt-4 pb-16 sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-ploca bg-akcija-korisnici px-4 py-3 text-white sm:px-6 sm:py-4">
                        <h1 className="text-h1">Korisnici</h1>
                        <p className="text-sitno">Dodela uloga, ručna verifikacija i reset šifre</p>
                    </div>

                    <ListaZahteva
                        pocetniZahtevi={zahteviVerifikacije}
                        idNaslova="zahtevi-verifikacije"
                        naslov="Zahtevi za ručnu verifikaciju"
                        opis="Kod im nije stigao mejlom. Pre odobravanja proverite da li ime i broj indeksa odgovaraju studentskom mejlu."
                        putanja={(id) => `/admin/korisnici/${id}/verifikacija`}
                        porukaOdobreno={(z) => `${z.ime} ${z.prezime} je verifikovan`}
                    />

                    <ListaZahteva
                        pocetniZahtevi={zahteviResetaSifre}
                        idNaslova="zahtevi-reseta"
                        naslov="Zahtevi za reset šifre"
                        opis="Kod za reset im nije stigao mejlom. Odobrite samo ako ste sigurni da je zahtev poslao vlasnik naloga (npr. javio vam se sa svog mejla). Posle odobrenja, pri sledećoj prijavi iz pregledača iz kog je poslao zahtev, postavlja novu šifru; odobrenje važi 7 dana."
                        putanja={(id) => `/admin/korisnici/${id}/reset-sifre`}
                        porukaOdobreno={(z) => `Reset šifre odobren za ${z.ime} ${z.prezime}`}
                    />

                    <div className="flex flex-col gap-4 rounded-ploca bg-list p-4 sm:p-6">
                        <form role="search" onSubmit={pretrazi} className="flex flex-col gap-2 sm:flex-row">
                            <input
                                type="search"
                                value={unosPretrage}
                                onChange={(e) => podesiUnosPretrage(e.target.value)}
                                aria-label="Pretraži korisnike"
                                placeholder="Ime, mejl ili broj indeksa"
                                className={KLASE_POLJA}
                            />
                            <button type="submit" className={`${GLAVNO_DUGME} shrink-0`}>
                                Pretraži
                            </button>
                        </form>

                        {redovi.length === 0 ? (
                            <div className="flex flex-col items-start gap-3 py-4">
                                <p className="font-bold">Nema korisnika za prikaz.</p>
                                {pretraga && (
                                    <button type="button" onClick={obrisiPretragu} className={IVICNO_DUGME}>
                                        Obriši pretragu
                                    </button>
                                )}
                            </div>
                        ) : (
                            <table className="w-full border-collapse max-sm:block">
                                <thead className="max-sm:sr-only">
                                    <tr>
                                        <th scope="col" className={ZAGLAVLJE_KOLONE}>Korisnik</th>
                                        <th scope="col" className={ZAGLAVLJE_KOLONE}>Broj indeksa</th>
                                        <th scope="col" className={`${ZAGLAVLJE_KOLONE} sm:w-80`}>Uloga</th>
                                    </tr>
                                </thead>
                                <tbody className="max-sm:block">
                                    {redovi.map((k) => {
                                        const ceka = zaPotvrdu?.korisnikId === k.korisnik_id;
                                        const novaUloga = ceka ? uloge.find((u) => u.id === zaPotvrdu.ulogaId) : null;

                                        return (
                                            <tr key={k.korisnik_id} className="border-b border-linija max-sm:block max-sm:py-3">
                                                <td className={`${CELIJA} break-words [overflow-wrap:anywhere]`}>
                                                    <span className="block font-bold">{k.ime} {k.prezime}</span>
                                                    <span className="block text-sitno text-tekst-2">{k.email}</span>
                                                </td>
                                                <td className={`${CELIJA} tabular-nums`}>
                                                    <span className="text-sitno text-tekst-2 sm:hidden">Indeks: </span>
                                                    {k.broj_indeksa || '—'}
                                                </td>
                                                <td className={CELIJA}>
                                                    <select
                                                        value={ceka ? zaPotvrdu.ulogaId : k.uloga_id}
                                                        disabled={cuvaId === k.korisnik_id}
                                                        onChange={(e) => izaberiUlogu(k, e.target.value)}
                                                        aria-label={`Uloga korisnika ${k.ime} ${k.prezime}`}
                                                        className={`${KLASE_POLJA} cursor-pointer`}
                                                    >
                                                        {uloge.map((u) => (
                                                            <option key={u.id} value={u.id}>{u.naziv}</option>
                                                        ))}
                                                    </select>

                                                    {ceka && (
                                                        <div role="alertdialog" aria-label="Potvrda promene uloge" className="mt-2 flex flex-col gap-2 rounded-polje border-2 border-greska p-3">
                                                            <p className="text-sitno font-bold">
                                                                Dodeliti ulogu „{novaUloga?.naziv}“ korisniku {k.ime} {k.prezime}?
                                                            </p>
                                                            <div className="flex flex-wrap gap-2">
                                                                <button type="button" onClick={potvrdiUlogu} className={GLAVNO_DUGME}>
                                                                    Potvrdi
                                                                </button>
                                                                <button type="button" onClick={() => podesiZaPotvrdu(null)} className={SPOREDNO_DUGME}>
                                                                    Otkaži
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
