import Navbar from "../Komponente/Alati/Navbar";
import { useEffect, useState } from "react";
import { prikaziToastNotifikaciju } from "../PomocniAlati/ToastNotifikacijaServis";
import TipToastNotifikacije from "../PomocniAlati/TipToastNotifikacije";
import { koristiGlobalniKontekst } from "../Konteksti";
import PrikazMaterijala from "../Komponente/PrikazMaterijala";
import CarouselParlamenta from "../Komponente/CarouselParlamenta";
import { usePage } from '@inertiajs/react';

export default function Home({ smerovi, flash, dostupniDepartmani, dostupniNivoiStudija, dostupniTipoviMaterijala, dostupniMaterijali, najnovijeObjave = []}){
  const {podesiPodatke} = koristiGlobalniKontekst();
  const { ulogovanKorisnik, prikaziParlament } = usePage().props;
  const [tekstMaterijala, podesiTekstMaterijal] = useState('Najnoviji materijali: ')

  
  useEffect(()=>{
    if(flash.error){
      prikaziToastNotifikaciju(flash.error, TipToastNotifikacije.Greska);
    } else if (flash.success){
      prikaziToastNotifikaciju(flash.success, TipToastNotifikacije.Uspesno);
    }
    podesiPodatke({
      dostupniDepartmani: dostupniDepartmani,
      dostupniNivoiStudija: dostupniNivoiStudija,
      dostupniTipoviMaterijala: dostupniTipoviMaterijala
    })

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
        <PrikazMaterijala materijali={dostupniMaterijali.data} tekst={tekstMaterijala} />
        {prikaziParlament && <CarouselParlamenta objave={najnovijeObjave} />}
      </main>
    </div>
  </div>

  );
}