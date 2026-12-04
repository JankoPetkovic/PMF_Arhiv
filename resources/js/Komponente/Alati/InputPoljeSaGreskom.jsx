import { useId, useState } from 'react';
import { FaRegEye, FaRegEyeSlash } from 'react-icons/fa';

export default function InputPoljeSaGreskom({labela, vrednost, obradiPromenu, greska, tipPolja = 'text'}){
    const [prikaziSifru, podesiPrikazivanjeSifre] = useState(false);

    const id = useId();
    const idGreske = `${id}-greska`;

    const klasePolja = `h-11.5 w-full rounded-polje bg-list px-3 text-tekst ${greska ? 'border-2 border-greska' : 'border border-linija-polja'}`;
    const atributiGreske = {
        'aria-invalid': Boolean(greska),
        'aria-describedby': greska ? idGreske : undefined,
    };
    const porukaGreske = greska && (
        <p id={idGreske} role="alert" className="text-sitno font-bold text-greska">{greska}</p>
    );

    const obradiChange = (e) => {
        if (tipPolja === 'number') {
            const value = e.target.value.replace(/[^0-9]/g, '');
            e.target.value = value;
        }
        obradiPromenu(e);
    }

    const proveraJacineSifre = (sifra) => {
        const imaVelikoSlovo = /[A-Z]/.test(sifra);
        const imaMaloSlovo = /[a-z]/.test(sifra);
        const imaBroj = /[0-9]/.test(sifra);
        const imaZnak = /[!@#$%^&*(),.?":{}|<>]/.test(sifra);
        const dovoljnaDuzina = sifra.length >= 8;

        return {
            dovoljnaDuzina,
            imaVelikoSlovo,
            imaMaloSlovo,
            imaBroj,
            imaZnak,
            validna: dovoljnaDuzina && imaVelikoSlovo && imaMaloSlovo && imaBroj && imaZnak
        };
    }

    if (tipPolja === 'sifra' || tipPolja === 'potvrda_sifre') {
        const jacinaSifre = tipPolja === 'sifra' ? proveraJacineSifre(vrednost) : null;
        const uslovi = jacinaSifre && [
            [jacinaSifre.dovoljnaDuzina, 'Minimum 8 karaktera'],
            [jacinaSifre.imaVelikoSlovo, 'Veliko slovo (A-Z)'],
            [jacinaSifre.imaMaloSlovo, 'Malo slovo (a-z)'],
            [jacinaSifre.imaBroj, 'Broj (0-9)'],
            [jacinaSifre.imaZnak, 'Specijalni znak (!@#$%^&*)'],
        ];

        return (
            <div className="flex flex-col gap-1.5">
                <label htmlFor={id} className="text-sitno font-bold">{labela}</label>
                <div className="relative">
                    <input
                        id={id}
                        type={prikaziSifru ? "text" : "password"}
                        value={vrednost}
                        onChange={obradiChange}
                        className={`${klasePolja} pr-12`}
                        {...atributiGreske}
                    />
                    <button
                        type="button"
                        className="absolute top-1/2 right-0 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-tekst-2"
                        onClick={() => podesiPrikazivanjeSifre(!prikaziSifru)}
                        aria-label={prikaziSifru ? "Sakrij šifru" : "Prikaži šifru"}
                        title={prikaziSifru ? "Sakrij šifru" : "Prikaži šifru"}
                    >
                        {prikaziSifru ? <FaRegEye size={20} aria-hidden="true"/> : <FaRegEyeSlash size={20} aria-hidden="true"/>}
                    </button>
                </div>

                {tipPolja === 'sifra' && vrednost && uslovi && (
                    <ul className="text-sitno">
                        {uslovi.map(([ispunjen, opis]) => (
                            // Znak se menja zajedno sa bojom, da stanje ne zavisi samo od boje.
                            <li key={opis} className={ispunjen ? 'text-uspeh' : 'text-greska'}>
                                {ispunjen ? '✓' : '✗'} {opis}
                            </li>
                        ))}
                    </ul>
                )}

                {porukaGreske}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sitno font-bold">{labela}</label>
            <input
                id={id}
                type={tipPolja === 'number' ? 'text' : tipPolja}
                value={vrednost}
                onChange={obradiChange}
                inputMode={tipPolja === 'number' ? 'numeric' : 'text'}
                pattern={tipPolja === 'number' ? '[0-9]*' : undefined}
                className={klasePolja}
                {...atributiGreske}
            />
            {porukaGreske}
        </div>
    )
}
