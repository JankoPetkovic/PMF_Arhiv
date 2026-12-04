// Izbor teme: pamti se u pregledaču; bez izbora prati podešavanje uređaja.
import { useSyncExternalStore } from 'react';

const slusaoci = new Set();
const pretplati = (f) => {
  slusaoci.add(f);
  return () => slusaoci.delete(f);
};
const procitaj = () => document.documentElement.dataset.tema ?? 'svetla';

function postavi(tema) {
  document.documentElement.dataset.tema = tema;
  slusaoci.forEach((f) => f());
}

function sacuvanIzbor() {
  try {
    return localStorage.getItem('tema');
  } catch {
    return null;
  }
}

// Dok korisnik nije sam izabrao temu, prati i kasnije promene na uređaju.
// Izbor napravljen u ovoj poseti važi i kad ga pregledač ne može sačuvati.
let izabranoRucno = false;
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (dogadjaj) => {
  if (!izabranoRucno && !sacuvanIzbor()) postavi(dogadjaj.matches ? 'tamna' : 'svetla');
});

export function useTema() {
  const tema = useSyncExternalStore(pretplati, procitaj);

  const promeniTemu = () => {
    const nova = tema === 'tamna' ? 'svetla' : 'tamna';
    izabranoRucno = true;
    try {
      localStorage.setItem('tema', nova);
    } catch {
      // privatni režim: izbor važi samo do osvežavanja
    }
    postavi(nova);
  };

  return { tema, promeniTemu };
}
