"use client";

import { useInView } from "motion/react";
import { useMemo, useRef } from "react";
import TestoCifrato from "@/components/TestoCifrato";

// Piccola etichetta in stile codice sopra i titoli: si decifra quando entra nello schermo
export default function EtichettaCifrata({ testo }: { testo: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const visibile = useInView(ref, { once: true, amount: 1 });
  const parole = useMemo(() => [testo], [testo]);

  return (
    <p ref={ref} className="mb-3 font-mono text-xs tracking-[0.16em] text-accent uppercase">
      <TestoCifrato parole={parole} durata={1200} attivo={visibile} ingresso />
    </p>
  );
}
