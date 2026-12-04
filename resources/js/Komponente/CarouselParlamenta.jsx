import { Link } from "@inertiajs/react";
import { FaExternalLinkAlt } from "react-icons/fa";

// Po tabli B2 parlament je spisak naslova ispod materijala.
export default function CarouselParlamenta({ objave = [] }) {
    if (objave.length === 0) return null;

    return (
        <section className="flex flex-col rounded-ploca bg-staklo px-4 py-3.5 text-tekst sm:px-6 sm:py-5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl sm:text-h2">Studentski parlament</h2>
                <Link href="/parlament" className="flex min-h-11 items-center font-bold text-veza hover:underline">
                    Pogledaj sve →
                </Link>
            </div>

            <ul>
                {objave.slice(0, 5).map((objava) => (
                    <li key={objava.parlament_objava_id} className="flex items-center gap-2 border-t border-linija">
                        <Link href="/parlament" className="flex min-h-12 min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 py-2 hover:underline">
                            <span className="font-medium [overflow-wrap:anywhere]">{objava.naslov}</span>
                            {objava.datum_objave && <span className="text-sitno text-tekst-2">{objava.datum_objave}</span>}
                        </Link>
                        {objava.link && (
                            <a
                                href={objava.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Link uz objavu: ${objava.naslov}`}
                                title="Link"
                                className="flex h-11 w-11 shrink-0 items-center justify-center text-veza"
                            >
                                <FaExternalLinkAlt size={14} aria-hidden="true"/>
                            </a>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}
