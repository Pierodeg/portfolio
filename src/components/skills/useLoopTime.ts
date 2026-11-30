"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

// Dentro un passaggio di Cosa faccio (data-comparsa="1") si parte già oltre la dissolvenza d'ingresso (t > 150)
const INGRESSO = 200;

// Tempo (ms) di un'animazione in loop: avanza solo mentre l'elemento è visibile. giro conta i cicli completati.
// Dentro un passaggio di Cosa faccio il tempo resta fermo: è la posa che disegnano le particelle.
// inizio: il primo giro parte da lì, già dal primo fotogramma (i giri dopo partono da 0)
export function useLoopTime(total: number, inizio?: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [trascorso, setTrascorso] = useState(inizio ?? 0);

  useEffect(() => {
    if (reduce || !inView) return;
    const fermo = () => ref.current?.closest('[data-comparsa="1"]') != null;
    let start = performance.now() - (inizio ?? (fermo() ? INGRESSO : 0));
    let prima = performance.now();
    let last = 0;
    let frame = 0;
    const tick = (now: number) => {
      if (fermo()) start += now - prima;
      prima = now;
      if (now - last > 30) {
        last = now;
        // Il primo frame può avere un orario precedente a start
        setTrascorso(Math.max(0, now - start));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, total, inizio]);

  // Con animazioni ridotte si mostra direttamente lo stato finale
  if (reduce) return { ref, t: total - 1, giro: 0 };
  return { ref, t: trascorso % total, giro: Math.floor(trascorso / total) };
}
