# Redizajn „Registrator“ (B2): plan po koracima

Dizajn: https://claude.ai/artifact/3tc5MGg5TzmHHVUZzhbgjQ
Važe samo table „B2“ i „Mobilni…B2“. Tokeni su u `resources/css/app.css`.

Pravila: rute i imena propsova se ne menjaju, imena su na srpskom, funkcionalnost ostaje ista.

| # | Korak | Fajlovi | Table | Stanje |
|---|---|---|---|---|
| 1 | Tokeni, fontovi, MUI tema, `useTema` | `app.css`, `app.blade.php`, `app.jsx`, `PomocniAlati/` | | urađeno |
| 2 | Zaglavlje: logo, departmani, radnje, meni na telefonu | `Navbar`, `Departmani`, `BurgerMenu`, `Logo`, `Home` | OpcijaB2, MobilniB2 | urađeno |
| 3 | Okvir dijaloga i zajednička polja | `Dialog`, `InputPoljeSaGreskom`, `CustomSelect`, `UnosKoda` | PrijavaB2 | urađeno |
| 4 | Home: kartica materijala, mreža, pretraga, parlament, prazno stanje i učitavanje | `KarticaMaterijala`, `PrikazMaterijala`, `OcenaZvezdice`, `PretragaMaterijala`, `CarouselParlamenta` | OpcijaB2, MobilniB2 | urađeno |
| 5 | Predmet (`/smerovi/{id}`) i izmena materijala | `Materijal`, `DialogIzmenaMaterijala` | PredmetB2 + mobilna | urađeno |
| 6 | Objava materijala | `ObjavaMaterijala`, `FajlUploader` | ObjavaB2 + mobilna | urađeno (dva koraka kao do sada; bez koraka „Pregled“ i trake napretka) |
| 7 | Prijava, registracija, verifikacija, reset šifre, podrška | `PrijaviSe`, `Registracija`, `VerifikacijaDialog`, `ZaboravljenaSifra`, `PrijaviProblem`, `*Kodom` | PrijavaB2, RegistracijaB2 + mobilne | urađeno (dijalozi kao do sada; bez jezičaka Prijava/Registracija) |
| 8 | Profil | `Korisnik`, `StatusVerifikacije` | KorisnikB2 + mobilna | urađeno (izbor smerova ostaje MUI polje; bez komentara na profilu) |
| 9 | Parlament: objave i ankete | `ParlamentObjave`, `Parlament/*` | ObjaveB2, AnketeB2 + mobilne | urađeno (ankete ostaju uz objave, bez posebne stranice) |
| 10 | Administracija | `AdminKorisnici`, `ImportDrive` | KorisniciB2, UvozB2 + mobilne | urađeno (bez kolone verifikacije, filtera uloga i stranica kod korisnika; uvoz zadržava podatke po fajlu) |
| 11 | Provera obe teme i kontrasta, pa objava dugmeta „Tema“ i praćenja teme uređaja | `Navbar`, `app.blade.php` | | urađeno |

## Otvorena pitanja

- **Pregled PDF-a** koristi ugrađeni prikazivač pregledača, bez trake sa table MaterijalB2.
- **Logo.** Table koriste isečak slike sajta, a kod koristi `/images/logo_tekst.svg`. Fajl na disku je
  `Logo_tekst.svg`; na Linux serveru razlika u velikom slovu lomi sliku (postojeće stanje).

## Tema

Dugme „Tema“ vidi se svima. Bez sačuvanog izbora prati se tema uređaja (`app.blade.php`, `useTema`).
Kontrast teksta je izmeren u obe teme. Boje departmana, akcija i parlamenta iste su u obe teme, pa na
tamnoj podlozi nisu dovoljno kontrastne za tekst: koriste se kao podloga za beli tekst ili kao ukras.

## Put do predmeta

Departman u zaglavlju → smer → predmet (po godinama). Vodi na `/smerovi/{id}?predmet={predmet_id}`;
ruta je ista, a `Materijal.jsx` bira predmet iz adrese. „Svi materijali smera“ vodi na `/smerovi/{id}`.

## Stranica materijala i komentari

Cela kartica vodi na `/materijal/{id}`. Izmena, brisanje i prijava problema su na toj stranici (meni sa tri
tačke je uklonjen). `/m/{id}/{slug}` i dalje vraća sam fajl.

Komentari postoje za predmet i za materijal (`/komentari`). Čitaju svi, pišu verifikovani korisnici, briše
autor ili Admin. Na serveru treba `php artisan migrate` i `npm run build`.
