import axios from "axios";
import { prikaziToastNotifikaciju } from "../ToastNotifikacijaServis";
import TipToastNotifikacije from "../TipToastNotifikacije";

export default class ServisKomentara {
    // cilj je { predmet_id } ili { materijal_id }
    static async vrati(cilj) {
        const odgovor = await axios.get('/komentari', { params: cilj });
        return odgovor.data;
    }

    static async dodaj(cilj, telo) {
        try {
            const odgovor = await axios.post('/komentari', { ...cilj, telo });
            return odgovor.data;
        } catch (greska) {
            const poruka = greska.response?.status === 403
                ? greska.response.data.message
                : 'Komentar nije objavljen';
            prikaziToastNotifikaciju(poruka, TipToastNotifikacije.Greska);
            throw greska;
        }
    }

    static async obrisi(id) {
        try {
            await axios.delete(`/komentari/${id}`);
        } catch (greska) {
            prikaziToastNotifikaciju('Komentar nije obrisan', TipToastNotifikacije.Greska);
            throw greska;
        }
    }
}
