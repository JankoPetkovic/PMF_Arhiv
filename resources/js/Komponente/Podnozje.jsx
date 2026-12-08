import { Link, usePage } from "@inertiajs/react";

// Podnožje svake stranice: vlasnik, kontakt i linkovi na pravila i donacije.
export default function Podnozje() {
    const { sajt, donacijeUkljucene } = usePage().props;

    return (
        <footer className="relative z-10 bg-[#14161a] px-4 py-6 text-sitno text-white/85 sm:px-6">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col gap-1">
                    <p><b className="text-white">PMF Arhiv</b> · nezavisan studentski projekat, nije zvanični sajt PMF-a.</p>
                    {sajt?.vlasnik && <p>Vlasnik sajta: {sajt.vlasnik}</p>}
                    {sajt?.kontakt && (
                        <p>Kontakt: <a href={`mailto:${sajt.kontakt}`} className="font-bold text-white underline">{sajt.kontakt}</a></p>
                    )}
                </div>
                <nav aria-label="Podnožje" className="flex flex-wrap gap-x-5">
                    <Link href="/pravila" className="flex min-h-11 items-center font-bold text-white underline">Uslovi i privatnost</Link>
                    {sajt?.repozitorijum && (
                        <a href={sajt.repozitorijum} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center font-bold text-white underline">Izvorni kod</a>
                    )}
                    {donacijeUkljucene && (
                        <Link href="/podrzi" className="flex min-h-11 items-center font-bold text-white underline">Podrži arhiv</Link>
                    )}
                </nav>
            </div>
        </footer>
    );
}
