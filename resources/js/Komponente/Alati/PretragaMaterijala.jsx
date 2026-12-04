import { useState, useEffect, useRef } from "react";
import axios from "axios";

export default function PretragaMaterijala({ podesiRezultate, inicijalniMaterijali, klase = "relative w-full max-w-md mx-auto mb-6" }) {
    const [pretraga, podesiPretragu] = useState("");
    const [timer, podesiTimer] = useState(null);
    const prviRender = useRef(true);

    useEffect(() => {
        if (prviRender.current) {
            prviRender.current = false;
            return;
        }

        if (pretraga.length < 3) {
            podesiRezultate(inicijalniMaterijali);
            return;
        }

        if (timer) clearTimeout(timer);

        const noviTimer = setTimeout(() => {
            axios
                .get(`/materijali`, { params: { pretraga: pretraga } })
                .then((res) => {
                    podesiRezultate(res.data.data ?? []);
                })
                .catch((err) => {
                    console.error("Greška pri pretrazi:", err);
                    podesiRezultate(inicijalniMaterijali);
                });
        }, 500); 

        podesiTimer(noviTimer);
    }, [pretraga]);

    return (
        <div className={klase}>
            <input
                type="search"
                value={pretraga}
                onChange={(e) => podesiPretragu(e.target.value)}
                placeholder="Pretraži materijale…"
                aria-label="Pretraži materijale"
                className="h-12 w-full rounded-polje border border-linija-polja bg-list px-3.5 text-tekst sm:h-11"
            />
        </div>
    );
}
