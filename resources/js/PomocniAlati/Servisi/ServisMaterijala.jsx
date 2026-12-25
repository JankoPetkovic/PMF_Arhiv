import axios from "axios";
import { prikaziToastNotifikaciju } from "../ToastNotifikacijaServis";
import TipToastNotifikacije from "../TipToastNotifikacije";

export default class ServisMaterijala {

    // `tiho`: stranica sama ispisuje da nema materijala.
    static async vratiMaterijale(filteri, { tiho = false } = {}){
        try{
            const odgovor = await axios.get('/materijali', {
                params:  filteri 
            });
            if(odgovor.data.data.length === 0){
                // Isti toastId: dva zahteva zaredom (npr. React StrictMode u razvoju) daju jednu poruku.
                if (!tiho) prikaziToastNotifikaciju('Trenutno nema materijala za aktivne filtere', TipToastNotifikacije.Info, { toastId: 'nema-materijala' });
                return false
            }
            else{
                return odgovor.data;    
            }
            
        } catch (greska) {
            prikaziToastNotifikaciju('Greška pri preuzimanju materijala', TipToastNotifikacije.Greska);
            throw greska
        }
    }

    // Bez poruka o grešci i praznom rezultatu; za spisak postojećih u formi za slanje.
    static async vratiPostojece(filteri){
        return (await axios.get('/materijali', { params: filteri })).data;
    }

    // Objava i slanje ne prikazuju grešku ovde: forma je ispisuje uz fajl na koji se odnosi.
    // Vraća { na_drugim_predmetima }: gde isti fajl već stoji.
    static async sacuvajMaterijal(podaci){
        return (await axios.post('/materijali', podaci)).data;
    }

    // Bez verifikovanog naloga materijal ide na odobrenje.
    static async posaljiNaOdobrenje(podaci){
        await axios.post('/materijali/posalji', podaci);
    }

    static async obrisiMaterijal(id){
        try{
            const odgovor = await axios.delete(`/materijali/${id}`);
            if(odgovor.status === 204){
                prikaziToastNotifikaciju("Uspešno uklonjen materijal", TipToastNotifikacije.Uspesno)
                return true;
            }
        } catch(greska){
            prikaziToastNotifikaciju("Greška prilikom uklanjanja materijala", TipToastNotifikacije.Greska)
            throw greska
        }
    }

    static async azurirajMaterijal(id, podaci) {
        try {
            const odgovor = await axios.put(`/materijali/${id}`, podaci);
            if (odgovor.status === 200) {
                return true;
            }
            return false;
        } catch (greska) {
            prikaziToastNotifikaciju("Greška prilikom ažuriranja materijala",TipToastNotifikacije.Greska);
            throw greska;
        }
    }

    // Vraća { prosecna_ocena, broj_ocena, moja_ocena }
    static async oceniMaterijal(id, ocena) {
        try {
            const odgovor = await axios.post(`/materijali/${id}/ocena`, { ocena });
            return odgovor.data;
        } catch (greska) {
            const poruka = greska.response?.status === 401
                ? "Morate biti prijavljeni da biste ocenili"
                : "Greška prilikom ocenjivanja";
            prikaziToastNotifikaciju(poruka, TipToastNotifikacije.Greska);
            throw greska;
        }
    }
}