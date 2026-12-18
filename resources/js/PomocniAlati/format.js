// Prikaz brojeva, iznosa i datuma na srpskom.
export const broj = (n) => Number(n).toLocaleString('sr-RS');

export const dinari = (iznos) => `${broj(iznos)} din`;

// "2026-12-08" -> "8. 12. 2026."
export const datumPrikaz = (datum) => {
    const [g, m, d] = String(datum).slice(0, 10).split('-');
    return `${Number(d)}. ${Number(m)}. ${g}.`;
};

// "2026-12-17", "2026-12-20" -> "17. 12. – 20. 12. 2026." (godina jednom kad je ista)
export const opsegDatuma = (od, doDatuma) => {
    if (!od || !doDatuma) return datumPrikaz(od || doDatuma);
    if (od.slice(0, 4) !== doDatuma.slice(0, 4)) return `${datumPrikaz(od)} – ${datumPrikaz(doDatuma)}`;
    return `${datumPrikaz(od).replace(/ \d{4}\.$/, '')} – ${datumPrikaz(doDatuma)}`;
};

const DANI = ['ned', 'pon', 'uto', 'sre', 'čet', 'pet', 'sub'];

// "2026-12-21T09:00" -> "pon 21. 12. u 9:00" (bez vremena: "pon 21. 12.")
export const terminIspita = (termin) => {
    const [g, m, d] = termin.slice(0, 10).split('-').map(Number);
    const vreme = termin.slice(11, 16);
    const dan = DANI[new Date(g, m - 1, d).getDay()];
    return `${dan} ${d}. ${m}.${vreme ? ` u ${Number(vreme.slice(0, 2))}:${vreme.slice(3)}` : ''}`;
};

// Broj dana od danas do datuma ("2026-12-20"); 0 = danas.
export const danaDo = (datum) => {
    const [g, m, d] = datum.split('-').map(Number);
    const danas = new Date();
    return Math.round((new Date(g, m - 1, d) - new Date(danas.getFullYear(), danas.getMonth(), danas.getDate())) / 86400000);
};
