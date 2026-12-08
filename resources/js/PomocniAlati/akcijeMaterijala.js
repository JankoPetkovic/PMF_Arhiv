// Radnje nad materijalom koje dele kartica i stranica materijala.
import axios from 'axios';
import { prikaziToastNotifikaciju } from './ToastNotifikacijaServis';
import TipToastNotifikacije from './TipToastNotifikacije';

// Ekstenzija -> naziv SVG ikonice u /public/file-icons.
const TIP_U_IKONICU = {
    pdf: 'pdf',
    doc: 'doc', docx: 'docx',
    ppt: 'ppt', pptx: 'pptx',
    xls: 'xls', xlsx: 'xlsx',
    txt: 'txt',
    odt: 'odt',
    zip: 'zip', rar: 'zip',
    png: 'png',
    jpg: 'jpg', jpeg: 'jpg',
};

export const tipFajla = (nazivFajla) => {
    const delovi = String(nazivFajla ?? '').split('.');
    return delovi.length < 2 ? null : delovi.pop().toLowerCase();
};

export const ikonicaFajla = (nazivFajla) => TIP_U_IKONICU[tipFajla(nazivFajla)] ?? null;

export const adresaStranice = (materijal) => `/materijal/${materijal.materijal_id}`;

export const preuzmiMaterijal = (materijal) => {
    const link = document.createElement('a');
    link.href = `/storage/${materijal.putanja_fajla}`;
    link.download = materijal.naziv;
    link.click();
    // Brojač preuzimanja za analitiku; greška ne sme da smeta preuzimanju.
    axios.post(`/materijal/${materijal.materijal_id}/preuzeto`).catch(() => {});
};

const napraviSlug = (tekst) =>
    (tekst || 'materijal')
        .toString()
        .toLowerCase()
        .replace(/č|ć/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'dj')
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

export const podeliMaterijal = (materijal) => {
    const kratakLink = `${window.location.origin}/m/${materijal.materijal_id}/${napraviSlug(materijal.predmet)}`;

    if (navigator.share) {
        navigator.share({ title: 'Materijal', text: 'Pogledaj ovaj materijal:', url: kratakLink });
    } else {
        navigator.clipboard.writeText(kratakLink);
        prikaziToastNotifikaciju('Link do materijala je kopiran u privremenu memoriju', TipToastNotifikacije.Info);
    }
};

// Ko sme da vidi autora i da menja ili briše materijal.
export const mozeUpravljatiMaterijalom = (korisnik, materijal) =>
    !!korisnik && (korisnik.uloga != 'Gost' || korisnik.korisnicki_email == materijal.korisnik);
