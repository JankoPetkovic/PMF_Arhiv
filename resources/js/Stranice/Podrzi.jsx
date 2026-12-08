import { useEffect, useState } from "react";
import { Link } from "@inertiajs/react";
import QRCode from "qrcode";
import Navbar from "../Komponente/Alati/Navbar";
import UpisUplata from "../Komponente/UpisUplata";
import { dinari, datumPrikaz } from "../PomocniAlati/format";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { IVICNO_DUGME, KLASE_POLJA } from "../PomocniAlati/klaseFormi";
import { FaRegCopy } from "react-icons/fa";

const PONUDJENI_IZNOSI = [200, 500, 1000, 2000];
const NAJVECI_IZNOS = 1000000;

// Tekst IPS QR koda po NBS standardu (polja odvojena znakom |).
function ipsTekst(donacije, iznos) {
    const primalac = donacije.mesto ? `${donacije.primalac}\n${donacije.mesto}` : donacije.primalac;
    return [
        'K:PR',
        'V:01',
        'C:1',
        `R:${donacije.racun}`,
        `N:${primalac}`,
        `I:RSD${iznos},00`,
        `SF:${donacije.sifra_placanja}`,
        `S:${donacije.svrha}`,
    ].join('|');
}

async function kopiraj(tekst, opis) {
    try {
        await navigator.clipboard.writeText(tekst);
        prikaziToastNotifikaciju(`${opis} kopiran`, TipToastNotifikacije.Uspesno);
    } catch (_) {
        prikaziToastNotifikaciju("Kopiranje nije uspelo, prepišite podatak ručno.", TipToastNotifikacije.Greska);
    }
}

function Podatak({ naziv, vrednost, kopija }) {
    return (
        <div className="flex items-center justify-between gap-3 border-t border-linija py-2">
            <div className="min-w-0">
                <dt className="text-sitno text-tekst-2">{naziv}</dt>
                <dd className="font-bold [overflow-wrap:anywhere]">{vrednost}</dd>
            </div>
            {kopija && (
                <button type="button" onClick={() => kopiraj(kopija, naziv)} className={`${IVICNO_DUGME} shrink-0`} aria-label={`Kopiraj: ${naziv}`}>
                    <FaRegCopy aria-hidden="true" /> Kopiraj
                </button>
            )}
        </div>
    );
}

function QrKod({ tekst }) {
    const [svg, podesiSvg] = useState('');

    useEffect(() => {
        let aktivan = true;
        QRCode.toString(tekst, { type: 'svg', errorCorrectionLevel: 'M', margin: 2 })
            .then((rezultat) => aktivan && podesiSvg(rezultat))
            .catch(() => aktivan && podesiSvg(''));
        return () => { aktivan = false; };
    }, [tekst]);

    // QR ostaje crn na belom i u tamnoj temi, da ga aplikacije banaka pročitaju.
    return (
        <div
            role="img"
            aria-label="IPS QR kod za uplatu"
            className="aspect-square w-full max-w-72 rounded-polje bg-white p-2 [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
        />
    );
}

// Napredak ka godišnjem cilju; uplate upisuje admin na dnu ove stranice.
function GodisnjiCilj({ cilj }) {
    const procenat = Math.min(100, Math.round((cilj.prikupljeno / cilj.cilj) * 100));
    const ispunjen = cilj.prikupljeno >= cilj.cilj;

    return (
        <section aria-labelledby="naslov-cilja" className="flex flex-col gap-3 rounded-ploca bg-staklo p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="naslov-cilja" className="text-h3 font-extrabold">Cilj za {cilj.godina}.</h2>
                <p className="text-tekst-2">
                    <b className="font-naslov text-h3 font-extrabold text-tekst">{dinari(cilj.prikupljeno)}</b> od {dinari(cilj.cilj)}
                </p>
            </div>
            <div
                role="progressbar"
                aria-label={`Prikupljeno za ${cilj.godina}. godinu`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={procenat}
                aria-valuetext={`${dinari(cilj.prikupljeno)} od ${dinari(cilj.cilj)}`}
                className="h-4 overflow-hidden rounded-full bg-linija"
            >
                <div className="h-full rounded-full bg-akcija-donacija transition-[width] duration-500" style={{ width: `${procenat}%` }} />
            </div>
            <p className="text-sitno text-tekst-2">
                {ispunjen
                    ? `Cilj je ispunjen, hvala svima! Prilozi i dalje pomažu.`
                    : `${procenat}% · još ${dinari(cilj.cilj - cilj.prikupljeno)} do cilja`}
                {' · '}{cilj.broj_uplata} {[2, 3, 4].includes(cilj.broj_uplata % 10) && ![12, 13, 14].includes(cilj.broj_uplata % 100) ? 'uplate' : 'uplata'} ove godine
            </p>
            {cilj.poslednje.length > 0 && (
                <div>
                    <h3 className="mb-1 text-sitno font-bold">Poslednje uplate</h3>
                    <ul>
                        {cilj.poslednje.map((uplata) => (
                            <li key={uplata.uplata_id} className="flex justify-between gap-3 border-t border-linija py-1.5">
                                <span className="min-w-0 [overflow-wrap:anywhere]">{uplata.darodavac || 'Anonimno'}</span>
                                <span className="shrink-0 text-tekst-2">{datumPrikaz(uplata.datum)} · <b className="text-tekst">{dinari(uplata.iznos)}</b></span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <p className="text-sitno text-tekst-2">Uplate se upisuju ručno sa izvoda, pa se pojave sa par dana zakašnjenja.</p>
        </section>
    );
}

function Uskoro() {
    return (
        <section className="rounded-ploca bg-staklo p-6 text-center">
            <p className="font-bold">Prilozi još nisu otvoreni.</p>
            <p className="text-tekst-2">Pogledajte ponovo uskoro.</p>
            <Link href="/" className="mt-2 inline-flex min-h-11 items-center font-bold underline">Nazad na početnu</Link>
        </section>
    );
}

export default function Podrzi({ donacije, cilj, uplate }) {
    const [iznos, podesiIznos] = useState(500);
    const [svojIznos, podesiSvojIznos] = useState('');

    const izabrani = svojIznos === '' ? iznos : Number(svojIznos);
    const ispravan = Number.isInteger(izabrani) && izabrani >= 1 && izabrani <= NAJVECI_IZNOS;

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[1100px] flex-col gap-3 px-3 pt-3 pb-10 text-tekst sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-pregrada bg-brend px-4 pt-2 pb-4 text-white sm:rounded-ploca sm:px-6 sm:pb-5">
                        <h1 className="text-h2 sm:text-h1">Podrži PMF Arhiv</h1>
                        <p className="max-w-[60ch]">
                            Arhiv je besplatan i bez reklama. Dobrovoljni prilozi služe isključivo za godišnje održavanje
                            sajta (hosting) i domena. Svaki iznos pomaže, a sajt ostaje isti i za one koji ne uplate.
                        </p>
                    </div>

                    {donacije && cilj && <GodisnjiCilj cilj={cilj} />}

                    {!donacije ? <Uskoro /> : (
                        <div className="flex flex-col gap-3 sm:gap-5 md:flex-row md:items-start">
                            <section aria-labelledby="naslov-qr" className="flex flex-col items-center gap-4 rounded-ploca bg-staklo p-4 sm:p-6 md:w-96 md:shrink-0">
                                <h2 id="naslov-qr" className="self-start text-h3 font-extrabold">Skeniraj i plati</h2>

                                <fieldset className="w-full">
                                    <legend className="mb-2 text-sitno font-bold">Iznos (RSD)</legend>
                                    <div className="grid grid-cols-4 gap-2">
                                        {PONUDJENI_IZNOSI.map((ponudjen) => {
                                            const izabran = svojIznos === '' && iznos === ponudjen;
                                            return (
                                                <button
                                                    key={ponudjen}
                                                    type="button"
                                                    aria-pressed={izabran}
                                                    onClick={() => { podesiIznos(ponudjen); podesiSvojIznos(''); }}
                                                    className={`min-h-11 cursor-pointer rounded-dugme border-2 font-bold ${izabran ? 'border-brend bg-brend text-white' : 'border-tekst'}`}
                                                >
                                                    {ponudjen}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <label className="mt-2 block">
                                        <span className="text-sitno text-tekst-2">Drugi iznos</span>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            min="1"
                                            max={NAJVECI_IZNOS}
                                            step="1"
                                            value={svojIznos}
                                            onChange={(e) => podesiSvojIznos(e.target.value)}
                                            placeholder="npr. 300"
                                            className={KLASE_POLJA}
                                        />
                                    </label>
                                </fieldset>

                                {ispravan ? (
                                    <QrKod tekst={ipsTekst(donacije, izabrani)} />
                                ) : (
                                    <p className="py-10 text-center font-bold">Unesite ceo iznos od 1 do {NAJVECI_IZNOS.toLocaleString('sr-RS')} dinara.</p>
                                )}

                                <p className="text-center text-sitno text-tekst-2">
                                    Otvorite aplikaciju svoje banke, izaberite <b>IPS skeniraj</b> i usmerite kameru na kod.
                                    Pre potvrde možete promeniti iznos.
                                </p>
                            </section>

                            <section aria-labelledby="naslov-nalog" className="flex min-w-0 flex-1 flex-col gap-2 rounded-ploca bg-staklo p-4 sm:p-6">
                                <h2 id="naslov-nalog" className="text-h3 font-extrabold">Ili popuni nalog</h2>
                                <dl>
                                    <Podatak naziv="Primalac" vrednost={donacije.mesto ? `${donacije.primalac}, ${donacije.mesto}` : donacije.primalac} kopija={donacije.primalac} />
                                    <Podatak naziv="Broj računa" vrednost={donacije.racun_prikaz} kopija={donacije.racun_prikaz} />
                                    <Podatak naziv="Svrha uplate" vrednost={donacije.svrha} kopija={donacije.svrha} />
                                    <Podatak naziv="Šifra plaćanja" vrednost={donacije.sifra_placanja} />
                                </dl>
                                <p className="border-t border-linija pt-3 text-sitno text-tekst-2">
                                    Uplata je dobrovoljni poklon i ne daje posebna prava na sajtu. Na sajtu se beleže samo iznos i datum,
                                    a ime samo uz vaš pristanak (<Link href="/pravila#uplate" className="font-bold underline">privatnost</Link>). Hvala!
                                </p>
                            </section>
                        </div>
                    )}

                    {uplate && (
                        <section aria-labelledby="naslov-uplata" className="flex flex-col gap-3 rounded-ploca border-2 border-dashed border-akcija-donacija bg-staklo p-4 sm:p-6">
                            <div>
                                <h2 id="naslov-uplata" className="text-h3 font-extrabold">Upis uplata</h2>
                                <p className="text-sitno text-tekst-2">Vidi samo admin. Uplate sa izvoda upisane ovde pune godišnji cilj.</p>
                            </div>
                            <UpisUplata uplate={uplate} />
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
}
