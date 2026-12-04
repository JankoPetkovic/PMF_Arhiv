import { useState } from 'react';
import { RxHamburgerMenu } from "react-icons/rx";

// Meni na telefonu za radnje koje ne staju u zaglavlje.
export default function BurgerMenu({ stavke }) {
  const [meniOtvoren, podesiMeni] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Meni"
        aria-expanded={meniOtvoren}
        onClick={() => podesiMeni(!meniOtvoren)}
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-t-polje bg-[#14161a] text-white"
      >
        <RxHamburgerMenu size={20} aria-hidden="true"/>
      </button>

      {meniOtvoren && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => podesiMeni(false)}/>
          <nav aria-label="Meni" className="absolute inset-x-0 top-full z-50 flex flex-col bg-list px-4 pt-1 pb-3 shadow-padajuci">
            {stavke.map(({ natpis, Ikonica, klik }) => (
              <button
                key={natpis}
                type="button"
                onClick={() => { podesiMeni(false); klik(); }}
                className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-linija text-left font-bold text-tekst first:border-t-0"
              >
                <Ikonica size={20} aria-hidden="true"/>
                {natpis}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
