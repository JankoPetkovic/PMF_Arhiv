// Pune imena klasa: Tailwind ne vidi klase sastavljene iz delova.
const IZGLED_DEPARTMANA = {
    biologija_i_ekologija: { pozadina: 'bg-dep-biologija', ivica: 'border-dep-biologija',
        ikonica: 'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l9-9' },
    geografija_i_turizam: { pozadina: 'bg-dep-geografija', ivica: 'border-dep-geografija',
        ikonica: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18' },
    matematika: { pozadina: 'bg-dep-matematika', ivica: 'border-dep-matematika',
        ikonica: 'M5 8h6M8 5v6M14 8h5M5 15l5 5M10 15l-5 5M14 16h5M14 19h5' },
    računarske_nauke: { pozadina: 'bg-dep-racunarstvo', ivica: 'border-dep-racunarstvo',
        ikonica: 'M3 4h18v12H3zM9 20h6M12 16v4M9 8l-2 2 2 2M15 8l2 2-2 2' },
    fizika: { pozadina: 'bg-dep-fizika', ivica: 'border-dep-fizika',
        ikonica: 'M12 11a1 1 0 100 2 1 1 0 000-2zM3 12c0-2 4-4 9-4s9 2 9 4-4 4-9 4-9-2-9-4zM7.5 4.2c1.7-1 5.5 1.4 8 5.7s2.7 8.9 1 9.9-5.5-1.4-8-5.7-2.7-8.9-1-9.9zM16.5 4.2c-1.7-1-5.5 1.4-8 5.7s-2.7 8.9-1 9.9 5.5-1.4 8-5.7 2.7-8.9 1-9.9z' },
    hemija: { pozadina: 'bg-dep-hemija', ivica: 'border-dep-hemija',
        ikonica: 'M9 3h6M10 3v6l-5 10a1.5 1.5 0 001.4 2h11.2a1.5 1.5 0 001.4-2l-5-10V3M7.5 15h9' },
};
const PODRAZUMEVANA_BOJA = { pozadina: 'bg-akcija-korisnici', ivica: 'border-akcija-korisnici' };

export const kljucDepartmana = (naziv) => naziv.toLowerCase().replace(/ /g, "_");

export const izgledDepartmana = (naziv) =>
    IZGLED_DEPARTMANA[kljucDepartmana(naziv ?? '')] ?? PODRAZUMEVANA_BOJA;
