import { useEffect, useRef } from "react";

/**
 * Polje za unos sestocifrenog koda iz mejla.
 * Prihvata i nalepljen tekst sa razmacima ("123 456") jer ocisti sve sto nije cifra.
 */
export default function UnosKoda({ vrednost, podesiVrednost, onemoguceno = false, naPotvrdu }) {
  const poljeRef = useRef(null);

  useEffect(() => {
    poljeRef.current?.focus();
  }, []);

  const obradiPromenu = (e) => {
    const ociscen = e.target.value.replace(/\D/g, "").slice(0, 6);
    podesiVrednost(ociscen);

    if (ociscen.length === 6 && naPotvrdu) {
      naPotvrdu(ociscen);
    }
  };

  return (
    <input
      ref={poljeRef}
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]*"
      maxLength={6}
      value={vrednost}
      onChange={obradiPromenu}
      disabled={onemoguceno}
      placeholder="000000"
      aria-label="Šestocifreni kod iz mejla"
      className="h-16 w-full rounded-ploca border border-linija-polja bg-list px-3 text-center indent-[0.5em] font-mono text-[28px] font-bold tracking-[0.5em] text-tekst disabled:opacity-60"
    />
  );
}
