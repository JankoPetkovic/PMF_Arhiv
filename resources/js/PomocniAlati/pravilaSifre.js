// Prva greška nove šifre, ili null ako šifra ispunjava sva pravila.
export const prvaGreskaSifre = (sifra) => {
  if (sifra.length < 8) return "Šifra mora imati najmanje 8 karaktera.";
  if (!/[A-Z]/.test(sifra)) return "Šifra mora sadržati najmanje jedno veliko slovo.";
  if (!/[a-z]/.test(sifra)) return "Šifra mora sadržati najmanje jedno malo slovo.";
  if (!/[0-9]/.test(sifra)) return "Šifra mora sadržati najmanje jedan broj.";
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(sifra)) return "Šifra mora sadržati najmanje jedan specijalni znak.";
  return null;
};
