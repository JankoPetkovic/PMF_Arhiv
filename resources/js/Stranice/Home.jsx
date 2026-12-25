import Navbar from "../Komponente/Alati/Navbar";
import { useEffect, useState } from "react";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { koristiGlobalniKontekst } from "../Konteksti";
import PrikazMaterijala from "../Komponente/PrikazMaterijala";
import { usePage } from '@inertiajs/react';
import { KarticaRoka } from "../Komponente/IspitniRok";

export default function Home({ smerovi, flash, dostupniDepartmani, dostupniNivoiStudija, dostupniTipoviMaterijala, dostupniMaterijali, ispitniRok}){
  const {podesiPodatke} = koristiGlobalniKontekst();
  const { ulogovanKorisnik } = usePage().props;
  const [tekstMaterijala, podesiTekstMaterijal] = useState('Najnoviji materijali: ')

  
  useEffect(()=>{
    if(flash.error){
      prikaziToastNotifikaciju(flash.error, TipToastNotifikacije.Greska);
    } else if (flash.success){
      prikaziToastNotifikaciju(flash.success, TipToastNotifikacije.Uspesno);
    }
    podesiPodatke((prethodni) => ({
      ...prethodni,
      dostupniDepartmani: dostupniDepartmani,
      dostupniNivoiStudija: dostupniNivoiStudija,
      dostupniTipoviMaterijala: dostupniTipoviMaterijala
    }))

    if(ulogovanKorisnik && ulogovanKorisnik?.smerovi_korisnika?.length > 0){
      podesiTekstMaterijal("Najnoviji materijali sa vaših smerova:")
    }
  }, [])

  return (
   <div className="relative min-h-screen">
    <div className="absolute inset-0 bg-[url('/storage/images/pozadina.jpg')] bg-cover bg-center blur-sm opacity-60 z-0"></div>

    
    <div className="relative z-10">
      <Navbar smerovi={smerovi} />
      <main className="mx-auto flex max-w-[1640px] flex-col gap-5 px-3 pt-4 pb-16 sm:gap-8 sm:px-6 sm:pt-7">
        {/* Na telefonu je kartica roka iznad materijala, na širem ekranu desno. */}
        <div className="flex flex-col gap-5 sm:gap-8 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <PrikazMaterijala materijali={dostupniMaterijali.data} tekst={tekstMaterijala} />
          </div>
          {ispitniRok && (
            <aside className="order-first lg:order-none lg:sticky lg:top-4 lg:w-80 lg:shrink-0">
              <KarticaRoka rok={ispitniRok} />
            </aside>
          )}
        </div>
      </main>
    </div>
  </div>

  );
}