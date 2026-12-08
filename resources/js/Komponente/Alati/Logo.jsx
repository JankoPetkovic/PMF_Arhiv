// Znak "Registrator": crvena fascikla je fakultet, šest pregrada su departmani.
// Viša pregrada je ona koju student trenutno gleda.
const PREGRADE = [
    ['#3f6212', 'M10 36V22a4 4 0 014-4h8a4 4 0 014 4v14z'],
    ['#0a6477', 'M27 36V22a4 4 0 014-4h8a4 4 0 014 4v14z'],
    ['#a8430a', 'M44 36V22a4 4 0 014-4h8a4 4 0 014 4v14z'],
    ['#1f4bd8', 'M61 36V16a4 4 0 014-4h8a4 4 0 014 4v20z'],
    ['#6a2ea8', 'M78 36V22a4 4 0 014-4h8a4 4 0 014 4v14z'],
    ['#0b6e4f', 'M95 36V22a4 4 0 014-4h8a4 4 0 014 4v14z'],
];

const SLOVA_PMF = 'M15 52h14a12 12 0 010 24h-5v16h-9zM24 60h5a4 4 0 010 8h-5zM46 92V52h9l7 18 7-18h9v40h-8V68l-6 16h-4l-6-16v24zM83 52h22v8h-13v8h11v8h-11v16h-9z';

export function ZnakPmfArhiva({ className = '' }) {
    return (
        <svg viewBox="0 0 120 120" aria-hidden="true" className={`block flex-none ${className}`}>
            {PREGRADE.map(([boja, putanja]) => <path key={boja} fill={boja} d={putanja} />)}
            <rect x="6" y="32" width="108" height="80" rx="10" fill="#c40f0f" />
            <path fill="#ffffff" fillRule="evenodd" d={SLOVA_PMF} />
        </svg>
    );
}

// Vodoravni znak i naziv za zaglavlje; boje znaka su iste u obe teme.
export default function Logo() {
    return (
        <a href="/" aria-label="PMF Arhiv, početna" className="flex items-center gap-2 py-2 no-underline md:gap-2.5 md:py-2.5">
            <ZnakPmfArhiva className="h-9 w-9 md:h-13 md:w-13" />
            <b className="whitespace-nowrap font-naslov text-2xl leading-[0.95] font-extrabold text-tekst md:text-4xl">PMF Arhiv</b>
        </a>
    );
}
