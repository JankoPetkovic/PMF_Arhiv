// Zajedničko za slanje materijala: šta sme da se pošalje, otvaranje forme sa bilo kog mesta i poruke o greškama.
import { prikaziToastNotifikaciju } from './ToastNotifikacijaServis';
import TipToastNotifikacije from './TipToastNotifikacije';

// Isti spisak kao FajlMaterijala::EKSTENZIJE na serveru.
export const EKSTENZIJE = [
    'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'rar', 'txt', 'odt',
    'png', 'jpg', 'jpeg', 'webp', 'heic', 'heif',
];

const DOGADJAJ_OTVORI = 'materijali:otvori-slanje';

/**
 * Otvara formu za slanje (živi u zaglavlju). Šta se ne navede, uzima se sa otvorene stranice.
 * @param {{smer?, predmet?, tip?: string, podtip?: string|null, skolskaGodina?: string}} pocetno
 */
export const otvoriSlanje = (pocetno = {}) =>
    window.dispatchEvent(new CustomEvent(DOGADJAJ_OTVORI, { detail: pocetno }));

export function pretplatiSeNaSlanje(rukovalac) {
    const naDogadjaj = (d) => rukovalac(d.detail);
    window.addEventListener(DOGADJAJ_OTVORI, naDogadjaj);
    return () => window.removeEventListener(DOGADJAJ_OTVORI, naDogadjaj);
}

// Rok iz kalendara -> podtip ispita u arhivi, tamo gde se nazivi razlikuju.
// Oktobarski rok u arhivi ima više podtipova, pa ga bira onaj ko šalje.
const PODTIP_ROKA = {
    'Januarsko-februarski': 'Januarsko - februarski rok',
    'Septembarski 1': 'Septembarski',
    'Septembarski 2': 'Septembarski',
    'Oktobarski': null,
};
export const podtipRoka = (rok) => (rok in PODTIP_ROKA ? PODTIP_ROKA[rok] : rok);

export const jeDriveVeza = (veza) => /^https:\/\/(drive|docs)\.google\.com\//i.test(veza);

const megabajta = (bajtova) => Math.floor(bajtova / (1024 * 1024));

// Zašto fajl ne može da se pošalje, ili null.
export function problemFajla(naziv, velicina, maksBajtova) {
    const delovi = naziv.split('.');
    const ekstenzija = delovi.length > 1 ? delovi.pop().toLowerCase() : '';
    if (!EKSTENZIJE.includes(ekstenzija)) {
        return ekstenzija ? `Format .${ekstenzija} nije podržan` : 'Nazivu nedostaje ekstenzija (npr. .pdf)';
    }
    if (maksBajtova && velicina > maksBajtova) return `Fajl je veći od ${megabajta(maksBajtova)} MB`;
    if (velicina === 0) return 'Fajl je prazan';
    return null;
}

// Posle ovih odgovora nema svrhe slati preostale fajlove.
export const prekidaSlanje = (greska) => !greska.response || [401, 419, 429, 503].includes(greska.response.status);

export function razlogGreske(greska) {
    const odgovor = greska.response;
    if (!odgovor) return 'Nema veze sa serverom. Proveri internet i pokušaj ponovo.';
    const prvaGreska = Object.values(odgovor.data?.errors ?? {}).flat()[0];
    switch (odgovor.status) {
        case 401:
        case 419: return 'Prijava je istekla. Prijavi se ponovo u novoj kartici, pa ovde pokušaj opet.';
        case 409: return odgovor.data?.message ?? 'Ovaj fajl već postoji.';
        case 413: return 'Fajl je prevelik za server.';
        case 422: return prvaGreska ?? 'Server nije prihvatio podatke.';
        case 429: return 'Previše slanja odjednom. Sačekaj minut, pa pokušaj ponovo.';
        case 503: return odgovor.data?.message ?? 'Server je trenutno zauzet. Pokušaj ponovo kasnije.';
        default: return 'Greška na serveru. Pokušaj ponovo.';
    }
}

// Poruka za grupu; veza uvek vodi na smer.
export async function pitajGrupu(smer, predmet) {
    const text = predmet
        ? `Ima li neko blanket ili skriptu iz predmeta ${predmet.naziv}? Može da se ubaci ovde, bez registracije:`
        : `Ima li neko blankete ili skripte za smer ${smer.naziv_smera}? Mogu da se ubace ovde, bez registracije:`;
    const url = `${window.location.origin}/smerovi/${smer.smer_id}`;
    try {
        if (navigator.share) {
            await navigator.share({ text, url });
        } else {
            await navigator.clipboard.writeText(`${text} ${url}`);
            prikaziToastNotifikaciju('Poruka je kopirana. Nalepi je u grupu.', TipToastNotifikacije.Uspesno);
        }
    } catch (greska) {
        // AbortError: korisnik je zatvorio meni za deljenje.
        if (greska.name !== 'AbortError') {
            prikaziToastNotifikaciju('Deljenje nije uspelo', TipToastNotifikacije.Greska);
        }
    }
}
