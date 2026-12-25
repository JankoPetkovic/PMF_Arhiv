import { opsegDatuma, terminIspita, danaDo } from "../PomocniAlati/format";
import { IVICNO_DUGME } from "../PomocniAlati/klaseFormi";

// Ispit je prošao kad su mu svi termini pre današnjeg dana.
const prosao = (ispit) => {
    const termini = [ispit.pismeni, ispit.usmeni].filter(Boolean);
    return termini.length > 0 && termini.every((t) => danaDo(t.slice(0, 10)) < 0);
};

const prviTermin = (ispit) => ispit.pismeni ?? ispit.usmeni ?? '9';

const dana = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'dan' : 'dana');

// "Prijava traje još 3 dana", "Prijava počinje sutra", "Rok je u toku"...
function stanjeRoka({ prijava, trajanje }) {
    if (prijava.u_toku) {
        const preostalo = danaDo(prijava.do) + 1;
        return { tekst: preostalo === 1 ? 'Danas je poslednji dan prijave' : `Prijava traje još ${preostalo} ${dana(preostalo)}`, aktivno: true };
    }
    const doPocetka = danaDo(prijava.od);
    if (doPocetka > 0) {
        return { tekst: doPocetka === 1 ? 'Prijava počinje sutra' : `Prijava počinje za ${doPocetka} ${dana(doPocetka)}`, aktivno: false };
    }
    if (danaDo(trajanje.od) <= 0) {
        return { tekst: 'Rok je u toku', aktivno: false };
    }
    return { tekst: 'Prijava je završena', aktivno: false };
}

function OznakaRoka({ rok }) {
    const stanje = stanjeRoka(rok);
    return (
        <p className={`self-start rounded-dugme px-3 py-1 text-sitno font-bold ${stanje.aktivno ? 'bg-akcija-objavi text-white' : 'border border-linija-polja'}`}>
            {stanje.tekst}
        </p>
    );
}

function Red({ naziv, children }) {
    return (
        <div className="flex flex-col">
            <dt className="text-sitno text-tekst-2">{naziv}</dt>
            <dd className="font-bold">{children}</dd>
        </div>
    );
}

function PrijavaITrajanje({ rok }) {
    return (
        <dl className="flex flex-col gap-2">
            <Red naziv="Prijava ispita">{opsegDatuma(rok.prijava.od, rok.prijava.do)}</Red>
            <Red naziv="Trajanje roka">{opsegDatuma(rok.trajanje.od, rok.trajanje.do)}</Red>
        </dl>
    );
}

// Trajanje roka na početnoj: jedno, ili po grupama kad se razlikuje (januarsko-februarski).
function TrajanjaRoka({ rok }) {
    if (rok.trajanja.length === 1) {
        return <p className="text-sitno">Za {rok.trajanja[0].za.join('; ')}</p>;
    }
    return (
        <ul className="flex flex-col gap-1 text-sitno">
            {rok.trajanja.map((t) => (
                <li key={t.od}>
                    <b>{opsegDatuma(t.od, t.do)}</b>: {t.za.join('; ')}
                </li>
            ))}
        </ul>
    );
}

// "Ispitni rok u toku" ili "Sledeći ispitni rok".
const naslovRoka = (rok) => (danaDo(rok.trajanje.od) <= 0 ? 'Ispitni rok u toku' : 'Sledeći ispitni rok');

// Kartica na početnoj: aktuelni rok (u toku, ili sledeći kad nijedan nije u toku), isti za sve godine.
export function KarticaRoka({ rok }) {
    return (
        <section aria-labelledby="sledeci-rok" className="flex flex-col gap-3 rounded-t-kartica rounded-b-ploca border-t-8 border-brend bg-staklo p-4 text-tekst">
            <div>
                <p className="text-sitno font-bold uppercase tracking-wide text-tekst-2">{naslovRoka(rok)}</p>
                <h2 id="sledeci-rok" className="text-h2">{rok.rok}</h2>
            </div>
            <OznakaRoka rok={rok}/>
            <PrijavaITrajanje rok={rok}/>
            <TrajanjaRoka rok={rok}/>

            {rok.kalendar ? (
                <a href={rok.kalendar} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-sitno font-bold underline">
                    Po akademskom kalendaru PMF-a.
                </a>
            ) : (
                <p className="text-sitno text-tekst-2">Po akademskom kalendaru PMF-a.</p>
            )}
        </section>
    );
}

function Termini({ ispit }) {
    return (
        <>
            {ispit.pismeni && <span className="block">Pismeni: {terminIspita(ispit.pismeni)}</span>}
            {ispit.usmeni && <span className="block">Usmeni: {terminIspita(ispit.usmeni)}</span>}
            {!ispit.pismeni && !ispit.usmeni && <span className="block">Termin nije objavljen</span>}
        </>
    );
}

function Napomena({ children }) {
    return <p className="rounded-polje border border-linija p-3 text-sitno">{children}</p>;
}

// Zašto ispita nema: smer nema raspored na sajtu (doktorske), raspored roka još nije objavljen,
// ili predmeta nema na rasporedu.
function BezIspita({ podaci, sekcija, nazivSmera, predmet = false }) {
    if (!podaci.ima_raspored) {
        return <Napomena>{predmet
            ? `Raspored ispita za smer ${nazivSmera}, kome pripada ovaj predmet, nije objavljen na sajtu fakulteta.`
            : 'Za ovaj smer raspored ispita nije objavljen na sajtu fakulteta.'}</Napomena>;
    }
    if (!sekcija.objavljen) return <Napomena>Raspored ispita za ovaj rok još nije objavljen.</Napomena>;
    return <Napomena>{predmet ? 'Predmet nije na rasporedu za ovaj rok.' : 'Nijedan predmet nije na rasporedu za ovaj rok.'}</Napomena>;
}

// "Ovaj rok nemaju studenti 1. godine." i slično, iz kalendara.
function NapomeneRoka({ sekcija }) {
    return sekcija.napomene?.map((n) => <p key={n} className="text-sitno text-tekst-2">{n}</p>);
}

function IzvorRasporeda({ sekcija }) {
    if (!sekcija.izvor) return null;
    return (
        <a href={sekcija.izvor} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center text-sitno font-bold underline">
            Raspored na sajtu PMF-a
        </a>
    );
}

// Stranica smera, aktuelni rok. Sa izabranim predmetom: termin njegovog ispita.
// Bez izabranog predmeta: termini svih predmeta smera.
// Uz završen ispit stoji dugme koje otvara formu za slanje blanketa (`posaljiBlanket(predmetId, sekcija)`).
export function IspitiSmera({ podaci, nazivSmera, predmetId, izaberiPredmet, posaljiBlanket, ivica = '', klase = '' }) {
    const okvir = `${ivica} ${klase} flex flex-col gap-3 rounded-t-kartica rounded-b-ploca border-t-8 bg-staklo p-4 text-tekst`;

    if (predmetId) {
        const predmet = podaci.predmeti[predmetId];
        const sekcija = predmet && podaci.sekcije.find((s) => s.kljuc === predmet.sekcija);
        if (!sekcija) return null;
        const ispit = predmet.ispit;

        return (
            <section aria-labelledby="ispit-predmeta" className={okvir}>
                <div>
                    <p className="text-sitno font-bold uppercase tracking-wide text-tekst-2">{naslovRoka(sekcija)}</p>
                    <h2 id="ispit-predmeta" className="text-h3">{sekcija.rok}</h2>
                </div>
                <OznakaRoka rok={sekcija}/>
                <PrijavaITrajanje rok={sekcija}/>
                <NapomeneRoka sekcija={sekcija}/>
                {ispit ? (
                    <dl className="flex flex-col gap-2 border-t border-linija pt-3">
                        {ispit.pismeni && <Red naziv="Pismeni">{terminIspita(ispit.pismeni)}</Red>}
                        {ispit.usmeni && <Red naziv="Usmeni">{terminIspita(ispit.usmeni)}</Red>}
                        {ispit.ispitivaci.length > 0 && <Red naziv="Ispitivači">{ispit.ispitivaci.join(', ')}</Red>}
                    </dl>
                ) : (
                    <BezIspita podaci={podaci} sekcija={sekcija} nazivSmera={nazivSmera} predmet/>
                )}
                {ispit && prosao(ispit) && (
                    <button type="button" onClick={() => posaljiBlanket(predmetId, sekcija)} className={IVICNO_DUGME}>
                        Imaš blanket?
                    </button>
                )}
                <IzvorRasporeda sekcija={sekcija}/>
            </section>
        );
    }

    return (
        <section aria-labelledby="ispiti-smera" className={okvir}>
            <h2 id="ispiti-smera" className="text-h3">{naslovRoka(podaci.sekcije[0])}</h2>
            {podaci.sekcije.map((sekcija, indeks) => {
                const ispiti = Object.entries(podaci.predmeti)
                    .filter(([, p]) => p.sekcija === sekcija.kljuc && p.ispit)
                    .map(([id, p]) => ({ id: Number(id), naziv: p.naziv, ...p.ispit }))
                    .sort((a, b) => prviTermin(a).localeCompare(prviTermin(b)));

                return (
                    <div key={sekcija.kljuc} className={`flex flex-col gap-2 ${indeks > 0 ? 'border-t-2 border-linija pt-3' : ''}`}>
                        <div>
                            <h3 className="text-h3">{sekcija.rok}</h3>
                            <p className="text-sitno text-tekst-2">
                                Prijava {opsegDatuma(sekcija.prijava.od, sekcija.prijava.do)} · rok {opsegDatuma(sekcija.trajanje.od, sekcija.trajanje.do)}
                            </p>
                        </div>
                        <OznakaRoka rok={sekcija}/>
                        <NapomeneRoka sekcija={sekcija}/>
                        {ispiti.length === 0 ? (
                            <BezIspita podaci={podaci} sekcija={sekcija}/>
                        ) : (
                            <ul aria-label={`Ispiti, ${sekcija.rok} rok`} className="-mx-1 flex max-h-96 flex-col overflow-y-auto lg:max-h-[50vh]">
                                {ispiti.map((i) => (
                                    <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-linija px-1 py-2 last:border-b-0">
                                        <div className={`min-w-0 flex-1 basis-40 ${prosao(i) ? 'opacity-60' : ''}`}>
                                            <button
                                                type="button"
                                                onClick={() => izaberiPredmet(i.id)}
                                                className="cursor-pointer text-left font-bold underline decoration-linija-polja underline-offset-2 hover:decoration-tekst"
                                            >
                                                {i.naziv}
                                            </button>
                                            <span className="block text-sitno text-tekst-2"><Termini ispit={i}/></span>
                                        </div>
                                        {prosao(i) && (
                                            <button
                                                type="button"
                                                aria-label={`Imaš blanket? ${i.naziv}`}
                                                onClick={() => posaljiBlanket(i.id, sekcija)}
                                                className={IVICNO_DUGME}
                                            >
                                                Imaš blanket?
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <IzvorRasporeda sekcija={sekcija}/>
                    </div>
                );
            })}
        </section>
    );
}
