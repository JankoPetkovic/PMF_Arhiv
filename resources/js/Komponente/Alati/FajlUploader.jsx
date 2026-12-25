import { useRef, useState } from 'react';
import { FiUpload } from "react-icons/fi";
import { usePage } from "@inertiajs/react";
import { EKSTENZIJE } from "../../PomocniAlati/slanjeMaterijala";

// iPhone sam pretvara HEIC fotografije u JPG samo ako stranica ne kaže da prima HEIC.
// JPG se vidi u svakom pregledaču, pa se tamo HEIC ne nudi.
const jeIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const PRIHVATA = EKSTENZIJE.filter((e) => !(jeIOS && e.startsWith('hei'))).map((e) => `.${e}`).join(',');

export default function FajlUploader({ onFajloviDodati }) {
  const { maksFajlBajtova } = usePage().props;
  const inputRef = useRef();
  const [prevuceno, podesiPrevuceno] = useState(false);

  const obradiPromenu = (e) => {
    const fajlovi = Array.from(e.target.files);
    if (fajlovi.length > 0) onFajloviDodati(fajlovi);
    e.target.value = '';
  };

  const obradiDrop = (e) => {
    e.preventDefault();
    podesiPrevuceno(false);
    const fajlovi = Array.from(e.dataTransfer.files);
    if (fajlovi.length > 0) onFajloviDodati(fajlovi);
  };

  return (
    <>
      <input
        type="file"
        multiple
        ref={inputRef}
        onChange={obradiPromenu}
        accept={PRIHVATA}
        className="hidden"
      />
      <button
        type="button"
        className={`flex w-full cursor-pointer flex-col items-center gap-2.5 rounded-ploca border-3 border-dashed px-5 py-8 text-center transition-colors ${
          prevuceno
            ? 'border-uspeh bg-list'
            : 'border-linija-polja hover:bg-list'
        }`}
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); podesiPrevuceno(true); }}
        onDragLeave={() => podesiPrevuceno(false)}
        onDrop={obradiDrop}
      >
        <FiUpload size={40} aria-hidden="true" className="shrink-0 text-uspeh" />
        <span className="font-naslov text-h2 font-extrabold">Prevuci fajlove ovde ili klikni</span>
        <span className="text-sitno text-tekst-2">
          PDF, DOC, PPT, XLS, ZIP, RAR, TXT, ODT, PNG, JPG, WEBP, HEIC · najviše {Math.floor(maksFajlBajtova / (1024 * 1024))} MB po fajlu
        </span>
      </button>
    </>
  );
}
