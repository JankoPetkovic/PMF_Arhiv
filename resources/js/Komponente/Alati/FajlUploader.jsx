import { useRef, useState } from 'react';
import { FiUpload } from "react-icons/fi";

export default function FajlUploader({ onFajloviDodati }) {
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
        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,.odt,.png,.jpg,.jpeg"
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
          PDF, DOC, PPT, XLS, ZIP, TXT, ODT, PNG, JPG · maks. 50MB po fajlu
        </span>
      </button>
    </>
  );
}
