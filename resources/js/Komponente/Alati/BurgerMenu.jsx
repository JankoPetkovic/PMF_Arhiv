import { useEffect, useRef, useState } from 'react';
import { RxHamburgerMenu, RxCross2 } from "react-icons/rx";

// Meni sa svim radnjama zaglavlja. Na telefonu je pune širine, od `md` naviše visi ispod dugmeta.
export default function BurgerMenu({ stavke }) {
  const [meniOtvoren, podesiMeni] = useState(false);
  const dugme = useRef(null);
  // Stavka sa oznakom (npr. zahtevi koji čekaju) označava i samo dugme menija.
  const imaOznaku = stavke.some((s) => s.oznaka);

  useEffect(() => {
    if (!meniOtvoren) return;
    const naTaster = (dogadjaj) => {
      if (dogadjaj.key === 'Escape') {
        podesiMeni(false);
        dugme.current?.focus();
      }
    };
    document.addEventListener('keydown', naTaster);
    return () => document.removeEventListener('keydown', naTaster);
  }, [meniOtvoren]);

  return (
    <div className="md:relative">
      <button
        ref={dugme}
        type="button"
        aria-label={meniOtvoren ? 'Zatvori meni' : imaOznaku ? 'Meni, ima stavki koje čekaju' : 'Meni'}
        aria-expanded={meniOtvoren}
        onClick={() => podesiMeni(!meniOtvoren)}
        className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-t-polje bg-[#14161a] text-white hover:brightness-150"
      >
        {meniOtvoren ? <RxCross2 size={22} aria-hidden="true"/> : <RxHamburgerMenu size={20} aria-hidden="true"/>}
        {imaOznaku && !meniOtvoren && (
          <span aria-hidden="true" className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-brend ring-2 ring-[#14161a]"/>
        )}
      </button>

      {meniOtvoren && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => podesiMeni(false)}/>
          <nav aria-label="Meni" className="absolute inset-x-0 top-full z-50 flex flex-col bg-list px-4 pt-1 pb-3 shadow-padajuci md:left-auto md:right-0 md:w-76 md:rounded-b-ploca md:rounded-tl-ploca md:px-3 md:pt-2">
            {stavke.map(({ natpis, Ikonica, boja, klik, oznaka, opisOznake }, indeks) => (
              <button
                key={natpis}
                type="button"
                autoFocus={indeks === 0}
                onClick={() => { podesiMeni(false); klik(); }}
                className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-linija text-left font-bold text-tekst first:border-t-0 hover:underline"
              >
                <span className={`${boja} flex h-8 w-8 flex-none items-center justify-center rounded-polje text-white`}>
                  <Ikonica size={17} aria-hidden="true"/>
                </span>
                {natpis}
                {oznaka && (
                  <span className="ml-auto rounded-full bg-brend px-2 py-0.5 text-sitno text-white tabular-nums">
                    {oznaka}<span className="sr-only"> {opisOznake}</span>
                  </span>
                )}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
