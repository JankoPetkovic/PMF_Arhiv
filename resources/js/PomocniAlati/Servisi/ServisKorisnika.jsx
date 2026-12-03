import axios from "axios";
import { prikaziToastNotifikaciju } from "../ToastNotifikacijaServis";
import TipToastNotifikacije from "../TipToastNotifikacije";

export default class ServisKorisnika {

    static async statusVerifikacije(mejl){
        try{
            const odgovor = await axios.get('/status-verifikacije', {
                params: { mejl }
            });
            return odgovor.data;
        } catch (greska) {
            prikaziToastNotifikaciju('Greska pri preuzimanju statusa verifikacije', TipToastNotifikacije.Greska);
            console.error('Greska pri preuzimanju statusa verifikacije', greska);
            throw greska
        }
    }

    static async verifikujKorisnika(korisnickiMejl){
        try{
            await axios.post('/posalji-verifikaciju', { mejl: korisnickiMejl });
            prikaziToastNotifikaciju('Kod za verifikaciju je poslat na mejl', TipToastNotifikacije.Info);
            return true;
        } catch (greska) {
            const poruka = greska.response?.status === 429
                ? greska.response.data.message
                : 'Greska pri slanju koda za verifikaciju';
            prikaziToastNotifikaciju(poruka, TipToastNotifikacije.Greska);
            console.error('Greska pri slanju koda za verifikaciju', greska);
            return false;
        }
    }

    /**
     * Potvrda verifikacije kodom iz mejla. Vraca status verifikacije.
     */
    static async potvrdiVerifikaciju(korisnickiMejl, kod){
        const odgovor = await axios.post('/potvrdi-verifikaciju', {
            mejl: korisnickiMejl,
            kod,
        }, { withCredentials: true });
        return odgovor.data;
    }

    /**
     * Potvrda koda za reset sifre. Vraca jednokratni token za poslednji korak.
     */
    static async potvrdiKodZaReset(email, kod){
        const odgovor = await axios.post('/potvrdi-kod-reset', { email, kod }, { withCredentials: true });
        return odgovor.data.token;
    }

    static async postaviNovuSifru(email, token, sifra, sifraPotvrda){
        const odgovor = await axios.post('/reset-sifre', {
            email,
            token,
            sifra,
            sifra_potvrda: sifraPotvrda,
        }, { withCredentials: true });
        return odgovor.data;
    }

    static async zatraziResetSifre(email) {
        try {
            const odgovor = await axios.post('/zatrazi-reset-sifre', { email }, { withCredentials: true });
            prikaziToastNotifikaciju("Kod za promenu lozinke je poslat na mejl!", TipToastNotifikacije.Uspesno);
            return odgovor.data;
        } catch (greska) {
            prikaziToastNotifikaciju(greska.response?.status === 429 ? greska.response.data.message : "Greška pri slanju emaila za promenu lozinke.", TipToastNotifikacije.Greska);
            throw greska;
        }
    }

    static async azurirajKorisnika(korisnikId, podaci) {
        try {
            const odgovor = await axios.put(`/korisnik/${korisnikId}`, podaci, {
                withCredentials: true,
            });
            prikaziToastNotifikaciju("Podaci korisnika su uspešno sačuvani!",TipToastNotifikacije.Info);
            return odgovor.data;
        } catch (greska) {
            if (greska.response?.status === 422) {
                prikaziToastNotifikaciju("Proveri unete podatke.",TipToastNotifikacije.Greska);
            } else {
                prikaziToastNotifikaciju("Došlo je do greške pri čuvanju podataka.",TipToastNotifikacije.Greska);
            }
            throw greska;
        }
    }
}