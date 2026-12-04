# PMF Arhiv — brief za redizajn

> Zalepi ceo ovaj fajl kao prvu poruku u novom razgovoru sa Claude-om.
> Sve je samodovoljno — ne treba mu pristup repozitorijumu.

---

## 1. Šta je proizvod

Studentski arhiv materijala Prirodno-matematičkog fakulteta. Studenti nalaze,
preuzimaju, ocenjuju i objavljuju skripte, rokove, ispite i beleške, grupisane
po departmanu, smeru, godini i predmetu. Drugi deo sajta je Studentski
parlament: objave (blog) i ankete.

Publika: studenti fakulteta. Jezik interfejsa je srpski. Pristup je zatvoren —
registracija je ograničena na adrese `@pmf.edu.rs`.

## 2. Uloge

| Uloga | Šta vidi i radi |
|---|---|
| Neulogovan | Pregled i pretraga materijala, javne objave parlamenta |
| Gost (id 1) | + objavljivanje materijala, ocenjivanje, svoj profil |
| Menadžer (id 3) | + moderacija materijala |
| Predstavnik parlamenta (id 4) | + objave i ankete parlamenta |
| Admin (id 2) | superuser — sve gore + dodela uloga, import sa Drive-a, izvoz podataka |

## 3. Tehnička ograničenja — ovo se NE menja

Dizajn mora da se sprovede unutar ovoga:

- **Laravel 11 + Inertia 2 + React 19**, bez SSR-a. Stranice su React komponente
  u `resources/js/Stranice/`.
- **Tailwind CSS v4.** Tokeni se definišu u `resources/css/app.css` unutar
  `@theme { }` (CSS varijable), ne u `tailwind.config.js`.
- **MUI v7** je prisutan i ostaje: `TablePagination`, `Tabs`, `CircularProgress`,
  `Tooltip`, plus `CustomSelect` građen nad MUI-jem. MUI komponente nose svoj
  podrazumevano taman tekst — ako pozadina postane tamna, svaka od njih traži
  `sx` override. Računaj na to.
- Ikonice: `react-icons`.
- Nema dizajn sistema, nema Figma fajla, nema storybook-a.

## 4. Trenutno stanje — iskreno

Generički Tailwind. Nema nijednog brend tokena. Ceo `app.css` je 15 linija i
sadrži samo font-sans (Instrument Sans), jednu senku i jednu visinu.

Najčešće klase u kodu, po učestalosti: `text-gray-400`, `text-white`,
`bg-white`, `text-gray-500`, `text-gray-600`, `border-gray-300`,
`border-blue-400`, `bg-blue-500`, `bg-gray-50`.

Dakle: bele kartice, sive ivice, plava dugmad. Izgleda kao neobrađen Tailwind
starter. To je polazna tačka.

## 5. Dogovoreni pravac — „PMF Lab"

Pravac je ranije izabran ali **nikada nije implementiran** — nema ga ni na
jednoj grani. Tretiraj ga kao nameru, ne kao postojeći kod.

**Naučni maksimalizam.** Tamna „radna ploča" sa blueprint mrežom, žive boje,
izražajna tipografija. Eksplicitno je odbijen čist minimalizam kao
„previše minimalistički" — traži se bogat pravac, sa karakterom.

Polazne odluke iz tog pravca (slobodno ih preispitaj i predloži bolje):

- Brend crvena `#e11414`, iz logoa fakulteta.
- Naslovi Space Grotesk, mono akcenti Space Mono, body Instrument Sans.
- Tamne površine + cyan i amber akcenti.
- Obrazac „svetle kartice na tamnoj ploči" — panel je taman, kartice materijala
  i forme ostaju bele radi čitljivosti.

**Zamka koju je prošli pokušaj otkrio:** ne postavljati svetlu boju teksta
globalno na `body`. Bele kartice se oslanjaju na nasleđeni tamni tekst. Svetli
tekst se postavlja eksplicitno, samo na tamnim površinama.

## 6. Ekrani

| Stranica | Ruta | Svrha | Ključni elementi |
|---|---|---|---|
| `Home` | `/` | Ulaz, pretraga, pregled | Hero, galerija departmana, filteri, mreža kartica materijala, carousel parlamenta |
| `Materijal` | `/m/{id}/{slug}` | Jedan materijal | Pregled fajla, metapodaci, ocene zvezdicama, preuzimanje, deljenje |
| `ObjavaMaterijala` | — | Otpremanje | Višekoračna forma, upload fajlova, izbor predmeta/tipa |
| `Registracija` | `/korisnik/registracija` | Nalog | Forma, jačina šifre, verifikacija mejla |
| `Korisnik` | — | Profil | Podaci, smerovi, status verifikacije, promena šifre, tabovi sa svojim materijalima |
| `ParlamentObjave` | `/parlament` | Blog + ankete | Lista objava, rich-text editor, graditelj anketa, popunjavanje ankete |
| `AdminKorisnici` | `/admin/korisnici` | Admin | Tabela korisnika, dodela uloga |
| `ImportDrive` | `/admin/import-drive` | Admin alat | Import sa Google Drive-a |

Prethodna odluka: `ImportDrive` i stranice-alatke ostaju svetle, kao radni alat.
Preispitaj da li i dalje ima smisla.

## 7. Komponente koje treba obraditi

**Okvir:** `Navbar`, `BurgerMenu`, `Logo`, `Dialog`

**Materijali:** `KarticaMaterijala`, `PrikazMaterijala`, `PretragaMaterijala`,
`Departmani`, `OcenaZvezdice`, `FajlUploader`, `DialogIzmenaMaterijala`

**Forme i nalog:** `PrijaviSe`, `InputPoljeSaGreskom`, `CustomSelect`,
`ZaboravljenaSifra`, `VerifikacijaDialog`, `PrijaviProblem`

**Unos koda (novo):** `UnosKoda`, `PromenaSifreKodom`, `PotvrdaVerifikacijeKodom`
— verifikacija naloga i reset šifre idu preko šestocifrenog koda iz mejla, ne
preko linka. Polje je centrirano, mono, `letter-spacing`, auto-submit na šestoj
cifri.

**Parlament:** `CarouselParlamenta`, `EditorTeksta`, `AnketaGraditelj`,
`AnketaForma`, `RezimeAnkete`

## 8. Jezik i imenovanje

Kod je na srpskom, latinicom: `KarticaMaterijala`, `podesiPrikaziDialog`,
`ucitava`, `greska`. Drži se te konvencije u svemu što predlažeš — nemoj
uvoditi engleske nazive komponenti i propsova.

Tekst mejlova je na ćirilici. Interfejs je na latinici.

## 9. Šta tražim nazad

1. **Dizajn sistem pre ekrana.** Tokeni (boje za svetlu i tamnu temu, skala
   tipografije, razmaci, radijusi, senke), pa komponente, pa tek onda stranice.
2. **Tokene u formatu Tailwind v4 `@theme`**, spremne da se zalepe u `app.css`.
3. **Ekrane kao artborde**, jedan po jedan, počev od `Home` — on nosi najviše
   obrazaca i ostalo se iz njega izvodi.
4. **Stanja, ne samo srećan slučaj:** prazna lista, greška, učitavanje,
   dugačak naziv materijala, kartica bez slike.
5. **Mobilni.** Studenti ovo otvaraju na telefonu. Mreža kartica i filteri su
   najkritičniji.
6. Za svaki ekran: kratko obrazloženje zašto tako, da mogu da ocenim odluku a
   ne samo sliku.

## 10. Granice

- Funkcionalnost ostaje identična. Ovo je vizuelni i UX redizajn, ne nova lista
  mogućnosti.
- Bez zamene MUI-ja ili Tailwind-a.
- Bez promene ruta i imena propsova — polomilo bi backend.
- Kontrast mora da prođe WCAG AA. Tamna tema i crveno-na-tamnom lako padnu na
  tome, proveri.
