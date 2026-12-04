import { useEffect, useRef, useState } from "react";
import { Link } from '@inertiajs/react';
import { FaArrowLeft, FaChevronDown } from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import { izgledDepartmana } from "../PomocniAlati/izgledDepartmana";

// Jezičci departmana u zaglavlju. Panel se pozicionira prema zaglavlju (relative).
export default function Departmani({ smerovi, className = '' }) {
    const [aktivniDepartman, podesiAktivniDepartman] = useState(null);
    const [izabranSmer, podesiIzabranSmer] = useState(null);
    const okvir = useRef(null);

    useEffect(() => {
        const klikVan = (e) => {
            if (okvir.current && !okvir.current.contains(e.target)) podesiAktivniDepartman(null);
        };
        const pritisakTastera = (e) => {
            if (e.key === 'Escape') podesiAktivniDepartman(null);
        };
        document.addEventListener("mousedown", klikVan);
        document.addEventListener("keydown", pritisakTastera);
        return () => {
            document.removeEventListener("mousedown", klikVan);
            document.removeEventListener("keydown", pritisakTastera);
        };
    }, []);

    const otvoren = smerovi.find(d => d.departman_id === aktivniDepartman);
    const bojaOtvorenog = otvoren && izgledDepartmana(otvoren.departman_naziv);

    // Panel prvo nudi smerove, a posle izbora smera njegove predmete.
    const smer = otvoren && Object.values(otvoren.nivo_studija).flat().find(s => s.id === izabranSmer);
    const godine = [...new Set((smer?.predmeti ?? []).map(p => p.godina))];

    return (
        <div ref={okvir} className="contents">
            <nav aria-label="Departmani" className={className}>
                {smerovi.map(departman => {
                    const izgled = izgledDepartmana(departman.departman_naziv);
                    const aktivan = departman.departman_id === aktivniDepartman;

                    return (
                        <button
                            key={departman.departman_id}
                            type="button"
                            aria-expanded={aktivan}
                            onClick={() => {
                                podesiIzabranSmer(null);
                                podesiAktivniDepartman(aktivan ? null : departman.departman_id);
                            }}
                            className={`${izgled.pozadina} ${aktivan ? 'h-17' : 'h-14'} flex min-w-0 cursor-pointer items-center gap-1.5 self-end rounded-t-pregrada px-2 text-left font-naslov text-base leading-[1.05] font-bold text-white transition-[height] md:max-w-42 md:flex-[1_1_112px] md:text-lg`}
                        >
                            {izgled.ikonica && (
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-5 w-5 shrink-0">
                                    <path d={izgled.ikonica}/>
                                </svg>
                            )}
                            <span className="min-w-0 flex-1">{departman.departman_naziv}</span>
                            <FaChevronDown size={11} aria-hidden="true" className={`hidden shrink-0 md:block ${aktivan ? 'rotate-180' : ''}`}/>
                        </button>
                    );
                })}
            </nav>

            {otvoren && (
                <div className="absolute inset-x-0 top-full md:px-6">
                    <div className={`${bojaOtvorenog.ivica} mx-auto flex max-h-[70vh] max-w-[1250px] flex-col gap-4 overflow-y-auto rounded-b-ploca border-t-8 bg-list px-4 pt-3 pb-5 text-tekst shadow-padajuci md:px-6`}>
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-h3 md:text-h2">{otvoren.departman_naziv}</h2>
                            <button
                                type="button"
                                aria-label="Zatvori izbor predmeta"
                                onClick={() => podesiAktivniDepartman(null)}
                                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
                            >
                                <IoMdClose size={24} aria-hidden="true"/>
                            </button>
                        </div>
                        {Object.keys(otvoren.nivo_studija).length === 0 && (
                            <p className="text-tekst-2">Na ovom departmanu još nema smerova.</p>
                        )}
                        {!smer && Object.entries(otvoren.nivo_studija).map(([nivo, smeroviNivoa]) => (
                            <div key={nivo} className="flex flex-col gap-2">
                                <h3 className="text-xl">{nivo}</h3>
                                <ul className="flex flex-wrap gap-2">
                                    {smeroviNivoa.map(stavka => (
                                        <li key={stavka.id}>
                                            <button
                                                type="button"
                                                onClick={() => podesiIzabranSmer(stavka.id)}
                                                className={`${bojaOtvorenog.ivica} flex min-h-11 cursor-pointer items-center rounded-dugme border-2 px-4 text-left font-bold hover:bg-linija`}
                                            >
                                                {stavka.naziv}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                        {smer && (
                            <section aria-label={`Predmeti smera ${smer.naziv}`} className="flex flex-col gap-3">
                                <button
                                    type="button"
                                    autoFocus
                                    onClick={() => podesiIzabranSmer(null)}
                                    className="flex min-h-11 cursor-pointer items-center gap-2 self-start font-bold underline"
                                >
                                    <FaArrowLeft size={12} aria-hidden="true"/> Svi smerovi
                                </button>
                                <div className="flex flex-wrap items-center justify-between gap-x-4">
                                    <h3 className="text-xl">{smer.naziv}</h3>
                                    <Link
                                        href={`/smerovi/${smer.id}`}
                                        className="flex min-h-11 items-center font-bold underline"
                                        onClick={() => podesiAktivniDepartman(null)}
                                    >
                                        Svi materijali smera
                                    </Link>
                                </div>
                                {godine.length === 0 && (
                                    <p className="text-tekst-2">Na ovom smeru još nema predmeta.</p>
                                )}
                                <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {godine.map(godina => (
                                        <div key={godina}>
                                            <h4 className="pb-1 font-naslov text-lg font-extrabold">{godina}. godina</h4>
                                            <ul>
                                                {smer.predmeti.filter(p => p.godina === godina).map(predmet => (
                                                    <li key={predmet.id} className="border-t border-linija">
                                                        <Link
                                                            href={`/smerovi/${smer.id}?predmet=${predmet.id}`}
                                                            className="flex min-h-11 items-center py-1 font-medium hover:underline"
                                                            onClick={() => podesiAktivniDepartman(null)}
                                                        >
                                                            {predmet.naziv}
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
