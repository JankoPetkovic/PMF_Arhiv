// Prikaz brojeva, iznosa i datuma na srpskom.
export const broj = (n) => Number(n).toLocaleString('sr-RS');

export const dinari = (iznos) => `${broj(iznos)} din`;

// "2026-12-08" -> "8. 12. 2026."
export const datumPrikaz = (datum) => {
    const [g, m, d] = String(datum).slice(0, 10).split('-');
    return `${Number(d)}. ${Number(m)}. ${g}.`;
};
