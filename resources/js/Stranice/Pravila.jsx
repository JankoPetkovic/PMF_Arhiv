import { Link, usePage } from "@inertiajs/react";
import Navbar from "../Komponente/Alati/Navbar";

const POSLEDNJA_IZMENA = '24. 12. 2026.';

function Odeljak({ id, naslov, children }) {
    return (
        <section aria-labelledby={id} className="flex flex-col gap-2">
            <h3 id={id} className="text-h3 font-extrabold">{naslov}</h3>
            {children}
        </section>
    );
}

function Spisak({ children }) {
    return <ul className="flex list-disc flex-col gap-1 pl-5">{children}</ul>;
}

export default function Pravila() {
    const { sajt } = usePage().props;
    const vlasnik = sajt?.vlasnik || 'vlasnik sajta';
    const kontakt = sajt?.kontakt;
    const Mejl = () => kontakt
        ? <a href={`mailto:${kontakt}`} className="font-bold underline">{kontakt}</a>
        : <span>kontakt mejl iz podnožja</span>;

    return (
        <div className="relative min-h-screen">
            <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>
            <div className="relative z-10">
                <Navbar />
                <main className="mx-auto flex max-w-[860px] flex-col gap-3 px-3 pt-3 pb-10 text-tekst sm:gap-5 sm:px-6 sm:pt-6">
                    <div className="rounded-pregrada bg-[#14161a] px-4 pt-2 pb-4 text-white sm:rounded-ploca sm:px-6 sm:pb-5">
                        <h1 className="text-h2 sm:text-h1">Uslovi i privatnost</h1>
                        <p className="text-sitno opacity-80">Poslednja izmena: {POSLEDNJA_IZMENA}</p>
                        <nav aria-label="Na ovoj stranici" className="mt-1 flex flex-wrap gap-x-5">
                            <a href="#uslovi" className="flex min-h-11 items-center font-bold underline">Uslovi korišćenja</a>
                            <a href="#privatnost" className="flex min-h-11 items-center font-bold underline">Privatnost</a>
                        </nav>
                    </div>

                    <article className="flex flex-col gap-8 rounded-ploca bg-staklo p-4 leading-relaxed sm:p-8">
                        <section aria-labelledby="uslovi" className="flex scroll-mt-4 flex-col gap-5">
                            <h2 id="uslovi" className="text-h2">Uslovi korišćenja</h2>

                            <Odeljak id="o-sajtu" naslov="O sajtu">
                                <p>
                                    PMF Arhiv je nezavisan studentski projekat za deljenje studijskih materijala. Nije zvanični sajt fakulteta
                                    i nije povezan sa njegovom upravom. Sajt vodi {vlasnik} (kontakt: <Mejl />).
                                </p>
                                <p>Korišćenjem sajta prihvatate ova pravila. Ako se ne slažete sa njima, nemojte koristiti sajt.</p>
                            </Odeljak>

                            <Odeljak id="nalog" naslov="Nalog">
                                <Spisak>
                                    <li>Pri registraciji upišite tačne podatke. Jedna osoba, jedan nalog.</li>
                                    <li>Lozinku čuvajte za sebe; za radnje sa vašeg naloga odgovarate vi.</li>
                                    <li>Nalog možete obrisati sami, na svom profilu (vidi „Brisanje naloga“ niže).</li>
                                </Spisak>
                            </Odeljak>

                            <Odeljak id="materijali" naslov="Objavljivanje materijala">
                                <p>Objavljujte samo ono što smete da delite, na primer:</p>
                                <Spisak>
                                    <li>svoje beleške, rešenja i sažetke;</li>
                                    <li>rokove, kolokvijume i zadatke koje je predmetni nastavnik već javno podelio studentima.</li>
                                </Spisak>
                                <p>Ne objavljujte:</p>
                                <Spisak>
                                    <li>knjige, skripte i druge tuđe radove čije deljenje autor nije dozvolio;</li>
                                    <li>lične podatke drugih ljudi (ocene, brojeve telefona, fotografije i slično);</li>
                                    <li>bilo šta nezakonito, uvredljivo ili zlonamerno (npr. zaražene fajlove).</li>
                                </Spisak>
                                <p>
                                    Objavljivanjem potvrđujete da imate pravo da delite materijal i dozvoljavate da ga drugi korisnici sajta
                                    pregledaju i preuzimaju. Ako smatrate da neki materijal krši vaša prava, pišite na <Mejl /> ili preko
                                    „Podrška“ u meniju, i uklonićemo ga.
                                </p>
                                <p>
                                    Materijal možete poslati i bez naloga ili sa nepotvrđenim nalogom. Tada ga prvo pregleda administrator i postaje
                                    javan tek kad ga odobri; odbijen materijal se briše.
                                </p>
                                <p>Administrator može bez najave ukloniti materijal ili komentar i ograničiti nalog koji krši ova pravila.</p>
                            </Odeljak>

                            <Odeljak id="komentari" naslov="Komentari i ocene">
                                <p>Budite pristojni i držite se teme. Uz komentar se prikazuje vaše ime i prezime.</p>
                            </Odeljak>

                            <Odeljak id="bez-garancije" naslov="Bez garancije">
                                <p>
                                    Materijale objavljuju studenti i mogu sadržati greške. Sajt se pruža „kakav jeste“, bez garancije da je
                                    uvek dostupan ili da je sadržaj tačan i potpun. Proverite važne stvari kod predmetnog nastavnika.
                                </p>
                            </Odeljak>

                            <Odeljak id="donacije" naslov="Donacije">
                                <Spisak>
                                    <li>Uplate su dobrovoljne. Sajt je isti i besplatan za sve, uplatili ili ne.</li>
                                    <li>Prilozi se koriste <b>isključivo za godišnje održavanje sajta (hosting) i domena</b>.</li>
                                    <li>Uplata je poklon i ne daje posebna prava na sajtu.</li>
                                    <li>Ako ste uplatili greškom, javite se na <Mejl />.</li>
                                </Spisak>
                            </Odeljak>

                            <Odeljak id="otvoren-kod" naslov="Otvoren kod">
                                <p>
                                    Izvorni kod sajta je javan{sajt?.repozitorijum && <> na adresi <a href={sajt.repozitorijum} target="_blank" rel="noopener noreferrer" className="font-bold underline [overflow-wrap:anywhere]">{sajt.repozitorijum}</a></>}.
                                    Kod je pod MIT licencom: svako može da ga preuzme, pokrene na svom računaru, menja i koristi, uz navođenje autora, i da predloži izmene (pull request).
                                </p>
                                <Spisak>
                                    <li>Predlog postaje deo sajta tek kada ga vlasnik pregleda i prihvati. Vlasnik može da odbije ili izmeni svaki predlog, bez obrazloženja.</li>
                                    <li>Repozitorijum sadrži samo kod. Podaci korisnika, lozinke, podešavanja servera i fajlovi materijala nisu u njemu.</li>
                                    <li>Bezbednosni propust ne prijavljujte javno, već na <Mejl />.</li>
                                </Spisak>
                            </Odeljak>

                            <Odeljak id="izmene" naslov="Izmene pravila">
                                <p>Pravila se mogu menjati; datum poslednje izmene je na vrhu stranice. Nastavkom korišćenja sajta posle izmene prihvatate nova pravila.</p>
                            </Odeljak>
                        </section>

                        <section aria-labelledby="privatnost" className="flex scroll-mt-4 flex-col gap-5 border-t border-linija pt-8">
                            <h2 id="privatnost" className="text-h2">Privatnost</h2>

                            <Odeljak id="rukovalac" naslov="Ko čuva podatke">
                                <p>
                                    Podatke o ličnosti obrađuje {vlasnik}, kao rukovalac, u skladu sa Zakonom o zaštiti podataka o ličnosti.
                                    Za sva pitanja o vašim podacima pišite na <Mejl />.
                                </p>
                            </Odeljak>

                            <Odeljak id="sta-cuvamo" naslov="Šta čuvamo i zašto">
                                <Spisak>
                                    <li><b>Podaci naloga:</b> ime, prezime, broj indeksa, mejl, godina studija, smerovi i predmeti. Potrebni su za nalog i verifikaciju da ste student.</li>
                                    <li><b>Lozinka:</b> čuva se samo u šifrovanom obliku (heš); niko je ne može pročitati, ni administrator.</li>
                                    <li><b>Mejl:</b> koristi se za kodove za verifikaciju i promenu lozinke i za važna obaveštenja. Ne šaljemo reklame.</li>
                                    <li><b>Vaš sadržaj:</b> objavljeni materijali, komentari i ocene.</li>
                                    <li>
                                        <b>Materijal poslat bez naloga:</b> čuvamo fajl ili vezu i izabrani predmet, bez podataka o pošiljaocu. Ako u istoj
                                        poseti napravite nalog ili se prijavite, materijal se vezuje za taj nalog, da bismo vam javili kad bude objavljen.
                                    </li>
                                    <li><b>Dnevnik radnji:</b> prijave, objave, izmene i brisanja, radi bezbednosti i rešavanja problema.</li>
                                    <li><b>Prijave problema:</b> tekst koji pošaljete preko „Podrška“.</li>
                                </Spisak>
                            </Odeljak>

                            <Odeljak id="ko-vidi" naslov="Ko vidi vaše podatke">
                                <Spisak>
                                    <li>Uz komentar se svima prikazuje vaše ime i prezime.</li>
                                    <li>Uz materijal koji objavite, prijavljeni korisnici vide vaš mejl. Neprijavljeni posetioci ga ne vide.</li>
                                    <li>Administrator vidi podatke naloga radi upravljanja sajtom.</li>
                                    <li>
                                        Podatke ne prodajemo i ne delimo radi reklama. Čuvaju se kod pružaoca hostinga, a mejlovi se šalju
                                        preko servisa za slanje pošte; oni podatke koriste samo za tu uslugu.
                                    </li>
                                </Spisak>
                            </Odeljak>

                            <Odeljak id="kolacici" naslov="Kolačići i statistika poseta">
                                <Spisak>
                                    <li>Koristimo samo kolačiće neophodne za rad sajta: sesiju (da ostanete prijavljeni) i zaštitu formi. Nema reklamnih ni analitičkih kolačića.</li>
                                    <li>Izbor svetle ili tamne teme čuva se samo u vašem pregledaču.</li>
                                    <li>
                                        Posete brojimo bez kolačića i bez čuvanja IP adrese: beležimo stranicu, datum, vrstu uređaja i sajt sa kog ste
                                        došli, uz otisak koji se menja svakog dana, pa vas ne možemo pratiti iz dana u dan. Statistiku vidi samo administrator, a podaci o posetama se automatski brišu posle godinu dana.
                                    </li>
                                </Spisak>
                            </Odeljak>

                            <Odeljak id="uplate" naslov="Uplate">
                                <p>
                                    Na sajtu se za uplatu beleže samo iznos i datum. Ime se prikazuje na stranici <Link href="/podrzi" className="font-bold underline">Podrži arhiv</Link> samo
                                    ako ste za to dali pristanak; inače piše „Anonimno“. Vaša banka i vlasnik računa na izvodu vide podatke uplatioca, kao kod svake uplate.
                                </p>
                            </Odeljak>

                            <Odeljak id="prava" naslov="Vaša prava">
                                <p>
                                    Imate pravo da tražite uvid u svoje podatke, njihovu ispravku ili brisanje, kao i ograničenje obrade. Pišite na <Mejl />.
                                    Ako smatrate da su vam prava povređena, možete podneti pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti.
                                </p>
                            </Odeljak>

                            <Odeljak id="brisanje" naslov="Brisanje naloga">
                                <p>Nalog brišete sami: <b>Korisnički profil → Lozinka → Obriši nalog</b>, uz potvrdu lozinkom. Tada se:</p>
                                <Spisak>
                                    <li>brišu ime, prezime, broj indeksa, mejl, smerovi, predmeti, vaši komentari, prijave problema i dnevnik radnji;</li>
                                    <li>materijali koje ste objavili ostaju u arhivu, ali bez vašeg imena i mejla;</li>
                                    <li>ocene ostaju u proseku, bez veze sa vama.</li>
                                </Spisak>
                                <p>Ako želite da uklonimo i materijale koje ste objavili, napišite to na <Mejl /> pre ili posle brisanja naloga.</p>
                            </Odeljak>
                        </section>
                    </article>
                </main>
            </div>
        </div>
    );
}
