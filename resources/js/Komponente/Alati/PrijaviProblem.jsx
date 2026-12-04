import axios from 'axios';
import { useId, useState } from 'react';
import { GLAVNO_DUGME } from '../../PomocniAlati/klaseFormi';
export default function PrijaviProblem({podesiPrikazDialoga, materijalId=false}){

    const [opisPrijave, podesiOpisPrijave] = useState('');
    const id = useId();

    const prijavi = () => {
        if(opisPrijave){
            if(materijalId){
                axios.post('/materijal.prijavi', {
                materijalId: materijalId,
                opisPrijave: opisPrijave
            })} else {
                axios.post('/prijavi-problem', {
                    opisPrijave: opisPrijave
                })
            }
        }
        podesiPrikazDialoga(false)     
    }

    return(
        <div className="flex w-full flex-col gap-3 sm:w-[28rem]">
            <div className="flex flex-col gap-1.5">
                <label htmlFor={id} className="text-sitno font-bold">Opiši problem</label>
                <textarea
                    className="min-h-32 w-full resize-y rounded-polje border border-linija-polja bg-list p-3 text-tekst"
                    id={id}
                    name="opisPrijave"
                    rows="4"
                    onChange={(e) => podesiOpisPrijave(e.target.value)}
                />
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-end">
                <button type="button" onClick={prijavi} className={GLAVNO_DUGME}>
                    Pošalji prijavu
                </button>
            </div>
        </div>
    )
}
