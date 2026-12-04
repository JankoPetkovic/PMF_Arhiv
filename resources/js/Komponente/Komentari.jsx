import { useEffect, useState } from "react";
import { usePage } from "@inertiajs/react";
import ServisKomentara from "../PomocniAlati/Servisi/ServisKomentara";
import { GLAVNO_DUGME, IVICNO_DUGME, TEKST_DUGME } from "../PomocniAlati/klaseFormi";

// Komentari o predmetu (`predmetId`) ili o materijalu (`materijalId`).
// Roditelj daje `key` po cilju, pa se stanje ne prenosi između ciljeva.
export default function Komentari({ predmetId, materijalId, naslov = 'Komentari', ivica = '' }) {
    const { ulogovanKorisnik } = usePage().props;
    const cilj = materijalId ? { materijal_id: materijalId } : { predmet_id: predmetId };

    const [komentari, podesiKomentare] = useState(null); // null = učitavanje
    const [greska, podesiGresku] = useState(false);
    const [telo, podesiTelo] = useState('');
    const [salje, podesiSalje] = useState(false);
    const [zaBrisanje, podesiZaBrisanje] = useState(null);

    const ucitaj = () => {
        podesiGresku(false);
        ServisKomentara.vrati(cilj)
            .then((lista) => podesiKomentare(Array.isArray(lista) ? lista : []))
            .catch(() => podesiGresku(true));
    };

    useEffect(() => { ucitaj(); }, []);

    const posalji = async (dogadjaj) => {
        dogadjaj.preventDefault();
        if (!telo.trim() || salje) return;
        podesiSalje(true);
        try {
            const novi = await ServisKomentara.dodaj(cilj, telo.trim());
            podesiKomentare((prethodni) => [novi, ...(prethodni ?? [])]);
            podesiTelo('');
        } catch (_) {
        } finally {
            podesiSalje(false);
        }
    };

    const obrisi = async (id) => {
        try {
            await ServisKomentara.obrisi(id);
            podesiKomentare((prethodni) => prethodni.filter((k) => k.komentar_id !== id));
        } catch (_) {
        } finally {
            podesiZaBrisanje(null);
        }
    };

    const verifikovan = ulogovanKorisnik?.status_verifikacije?.verifikovan;

    return (
        <section id="komentari" aria-label={naslov} className={`${ivica} flex scroll-mt-4 flex-col gap-3 rounded-t-kartica rounded-b-ploca border-t-8 bg-staklo p-4 text-tekst`}>
            <h2 className="text-h3 [overflow-wrap:anywhere]">
                {naslov}{komentari ? ` (${komentari.length})` : ''}
            </h2>

            {!ulogovanKorisnik ? (
                <p className="rounded-polje border border-linija p-3">Prijavite se da biste komentarisali.</p>
            ) : !verifikovan ? (
                <p className="rounded-polje border border-linija p-3">Verifikujte nalog da biste komentarisali.</p>
            ) : (
                <form onSubmit={posalji} className="flex flex-col gap-2">
                    <textarea
                        value={telo}
                        onChange={(e) => podesiTelo(e.target.value)}
                        aria-label="Vaš komentar"
                        placeholder="Napišite komentar"
                        rows={3}
                        maxLength={1000}
                        className="w-full resize-y rounded-polje border border-linija-polja bg-list px-3 py-2"
                    />
                    <button type="submit" disabled={!telo.trim() || salje} className={`${GLAVNO_DUGME} self-start`}>
                        {salje ? 'Objavljivanje…' : 'Objavi komentar'}
                    </button>
                </form>
            )}

            {greska ? (
                <div role="alert" className="flex flex-col items-start gap-2">
                    <p className="font-bold text-greska">Komentari nisu učitani.</p>
                    <button type="button" onClick={ucitaj} className={IVICNO_DUGME}>Pokušaj ponovo</button>
                </div>
            ) : komentari === null ? (
                <p role="status" className="text-sitno text-tekst-2">Učitavanje komentara…</p>
            ) : komentari.length === 0 ? (
                <p className="text-sitno text-tekst-2">Još nema komentara.</p>
            ) : (
                <ul>
                    {komentari.map((k) => (
                        <li key={k.komentar_id} className="border-t border-linija py-2.5">
                            <p>
                                <span className="font-bold">{k.autor}</span>{' '}
                                <span className="text-sitno text-tekst-2">{k.datum}</span>
                            </p>
                            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{k.telo}</p>
                            {k.moze_obrisati && (
                                zaBrisanje === k.komentar_id ? (
                                    <div className="flex flex-wrap items-center gap-4">
                                        <button type="button" onClick={() => obrisi(k.komentar_id)} className={`${TEKST_DUGME} text-greska`}>Potvrdi brisanje</button>
                                        <button type="button" onClick={() => podesiZaBrisanje(null)} className={TEKST_DUGME}>Otkaži</button>
                                    </div>
                                ) : (
                                    <button type="button" onClick={() => podesiZaBrisanje(k.komentar_id)} className={TEKST_DUGME}>Obriši</button>
                                )
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
