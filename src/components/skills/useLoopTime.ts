"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

// Tempo (ms) di un'animazione in loop: avanza solo mentre l'elemento è visibile. giro conta i cicli completati
export function useLoopTime(total: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [trascorso, setTrascorso] = useState(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const start = performance.now();
    let last = 0;
    let frame = 0;
    const tick = (now: number) => {
      if (now - last > 30) {
        last = now;
        // Il primo frame può avere un orario precedente a start
        setTrascorso(Math.max(0, now - start));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, total]);

  // Con animazioni ridotte si mostra direttamente lo stato finale
  if (reduce) return { ref, t: total - 1, giro: 0 };
  return { ref, t: trascorso % total, giro: Math.floor(trascorso / total) };
}
