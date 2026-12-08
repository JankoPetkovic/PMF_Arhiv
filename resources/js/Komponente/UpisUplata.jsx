import { router, useForm } from "@inertiajs/react";
import { dinari, datumPrikaz } from "../PomocniAlati/format";
import { GLAVNO_DUGME, KLASE_POLJA, TEKST_DUGME } from "../PomocniAlati/klaseFormi";

// Admin ručno upisuje uplate sa izvoda banke; one pune godišnji cilj na /podrzi.
export default function UpisUplata({ uplate }) {
    const danas = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD u lokalnom vremenu
    const forma = useForm({ iznos: '', datum: danas, darodavac: '' });

    const sacuvaj = (e) => {
        e.preventDefault();
        forma.post('/podrzi/uplate', {
            preserveScroll: true,
            onSuccess: () => forma.reset('iznos', 'darodavac'),
        });
    };

    const obrisi = (uplata) => {
        if (!window.confirm(`Obrisati uplatu od ${dinari(uplata.iznos)} (${datumPrikaz(uplata.datum)})?`)) return;
        router.delete(`/podrzi/uplate/${uplata.uplata_id}`, { preserveScroll: true });
    };

    const Greska = ({ polje }) => forma.errors[polje] ? <span className="text-sitno font-bold text-brend">{forma.errors[polje]}</span> : null;

    return (
        <div className="flex flex-col gap-4">
            <form onSubmit={sacuvaj} className="grid gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
                <label className="flex flex-col gap-1">
                    <span className="text-sitno font-bold">Iznos (RSD)</span>
                    <input type="number" min="1" step="1" required value={forma.data.iznos} onChange={(e) => forma.setData('iznos', e.target.value)} className={KLASE_POLJA} />
                    <Greska polje="iznos" />
                </label>
                <label className="flex flex-col gap-1">
                    <span className="text-sitno font-bold">Datum</span>
                    <input type="date" max={danas} required value={forma.data.datum} onChange={(e) => forma.setData('datum', e.target.value)} className={KLASE_POLJA} />
                    <Greska polje="datum" />
                </label>
                <label className="flex flex-col gap-1">
                    <span className="text-sitno font-bold">Ime na stranici <span className="font-normal text-tekst-2">(prazno = anonimno)</span></span>
                    <input type="text" maxLength={60} value={forma.data.darodavac} onChange={(e) => forma.setData('darodavac', e.target.value)} className={KLASE_POLJA} />
                    <Greska polje="darodavac" />
                </label>
                <button type="submit" disabled={forma.processing} className={GLAVNO_DUGME}>Upiši</button>
            </form>
            <p className="text-sitno text-tekst-2">Ime upišite samo ako se uplatilac složio da bude prikazan na ovoj stranici.</p>

            {uplate.length > 0 && (
                <div className="overflow-x-auto">
                    <table className="w-full text-sitno">
                        <thead className="text-left">
                            <tr><th className="py-1">Datum</th><th>Ime</th><th className="text-right">Iznos</th><th className="sr-only">Radnje</th></tr>
                        </thead>
                        <tbody>
                            {uplate.map((u) => (
                                <tr key={u.uplata_id} className="border-t border-linija">
                                    <td className="py-1 whitespace-nowrap">{datumPrikaz(u.datum)}</td>
                                    <td className="[overflow-wrap:anywhere]">{u.darodavac || <span className="text-tekst-2">Anonimno</span>}</td>
                                    <td className="text-right font-bold whitespace-nowrap">{dinari(u.iznos)}</td>
                                    <td className="text-right">
                                        <button type="button" onClick={() => obrisi(u)} className={TEKST_DUGME} aria-label={`Obriši uplatu od ${dinari(u.iznos)}`}>Obriši</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
