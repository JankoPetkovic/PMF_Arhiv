import { useRef } from "react";
import { FaBold, FaItalic, FaUnderline } from "react-icons/fa";

export default function EditorTeksta({ vrednost, podesiVrednost, placeholder = "", rows = 5 }) {
    const ref = useRef(null);

    // Omota selektovani tekst markerima (ili ubaci markere oko kursora).
    const omotaj = (marker) => {
        const ta = ref.current;
        if (!ta) return;
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const sel = vrednost.slice(start, end);
        const novo = vrednost.slice(0, start) + marker + sel + marker + vrednost.slice(end);
        podesiVrednost(novo);

        // Vrati fokus i selekciju (oko ubačenog teksta).
        requestAnimationFrame(() => {
            ta.focus();
            ta.selectionStart = start + marker.length;
            ta.selectionEnd = end + marker.length;
        });
    };

    const dugme = (onClick, naslov, deca) => (
        <button
            type="button"
            onMouseDown={(e) => e.preventDefault()} // ne gubi selekciju u textarea
            onClick={onClick}
            title={naslov}
            aria-label={naslov}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-polje hover:bg-glava"
        >
            {deca}
        </button>
    );

    return (
        <div className="overflow-hidden rounded-polje border border-linija-polja bg-list">
            <div role="toolbar" aria-label="Oblikovanje teksta" className="flex flex-wrap items-center gap-1 border-b border-linija px-1">
                {dugme(() => omotaj("**"), "Masno (**tekst**)", <FaBold size={12} />)}
                {dugme(() => omotaj("*"), "Kurziv (*tekst*)", <FaItalic size={12} />)}
                {dugme(() => omotaj("__"), "Podvučeno (__tekst__)", <FaUnderline size={12} />)}
                <span className="ml-auto px-2 text-xs text-tekst-2">**masno** · *kurziv* · __podvučeno__</span>
            </div>
            <textarea
                ref={ref}
                value={vrednost}
                onChange={(e) => podesiVrednost(e.target.value)}
                rows={rows}
                placeholder={placeholder}
                aria-label="Tekst"
                className="w-full resize-y bg-list px-3 py-2"
            />
        </div>
    );
}
