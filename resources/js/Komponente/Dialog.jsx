import Popup from "reactjs-popup";
import 'reactjs-popup/dist/index.css'; 
import { IoMdClose } from "react-icons/io";
import { useRef, useEffect } from "react";
import { koristiGlobalniKontekst } from "../Konteksti";

export default function Dialog({naslov, slika = null, sadrzaj, prikaziDialog, podesiPrikaziDialog, sirina = "w-[95vw] sm:w-auto"}) {
    const { upravljajKlikomVanElemenata } = koristiGlobalniKontekst();

    const prozor = useRef(null)

    const zatvoriDialogHandler = () => {
        podesiPrikaziDialog(!prikaziDialog);
    }

    const upravljajVidljivoscuProzora = (event) => {
        const referenceElemenata = [prozor];
        const kliknutoVan = upravljajKlikomVanElemenata(referenceElemenata, event, ["MuiPopper-root", 'Toastify__toast ']);
        if (kliknutoVan) {
            podesiPrikaziDialog(false);
        }
    };

    useEffect(() => {
        document.addEventListener("mousedown", upravljajVidljivoscuProzora);
        return () => {
            document.removeEventListener("mousedown", upravljajVidljivoscuProzora);
        };
    }, []);

    return (
        <Popup open={prikaziDialog}
            closeOnDocumentClick={false}
            contentStyle={{
                padding: 0,
                background: 'transparent',
                border: 'none',
                width: 'auto',
            }}
            overlayStyle={{
                background: 'rgba(10, 12, 16, 0.55)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
            }}
        >
            <div ref={prozor} className={`${sirina} max-w-[95vw] text-tekst`}>
                {/* Naslov i zatvaranje su jezičci registratora. */}
                <div className="flex items-end gap-1">
                    <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-t-pregrada bg-list px-4">
                        {slika !== null && <img src={slika} alt="" className="h-6 w-6 shrink-0"/>}
                        <h2 className="truncate text-2xl leading-none">{naslov}</h2>
                    </div>
                    <button
                        type="button"
                        aria-label="Zatvori"
                        onClick={zatvoriDialogHandler}
                        className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-t-pregrada bg-akcija-tema text-white hover:brightness-115"
                    >
                        <IoMdClose size={24} aria-hidden="true"/>
                    </button>
                </div>
                <div className="max-h-[80vh] overflow-x-hidden overflow-y-auto rounded-b-ploca bg-list p-4 shadow-padajuci sm:p-5">
                    {sadrzaj}
                </div>
            </div>
        </Popup>
    )
}
