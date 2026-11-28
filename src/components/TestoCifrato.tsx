"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

const SIMBOLI = "01<>/{}#*+=_|";

type Props = {
  /** Una parola si ri-cifra da sola; più parole si alternano */
  parole: readonly string[];
  /** Ogni quanti ms parte la cifratura automatica (senza: solo al passaggio del mouse) */
  intervallo?: number;
  /** Durata di una cifratura in ms */
  durata?: number;
  /** Il ciclo automatico parte solo quando è true, con una prima cifratura d'ingresso */
  attivo?: boolean;
  /** Senza intervallo: cifra una sola volta quando `attivo` diventa true */
  ingresso?: boolean;
  className?: string;
};

// Le lettere diventano simboli di codice e si ricompongono da sinistra verso destra
function cifra(target: string, durata: number, aggiorna: (s: string) => void, frame: { current: number }) {
  cancelAnimationFrame(frame.current);
  const inizio = performance.now();
  let ultimo = 0;
  const passo = (ora: number) => {
    const p = Math.min(1, (ora - inizio) / durata);
    if (p >= 1) {
      aggiorna(target);
      return;
    }
    if (ora - ultimo > 60) {
      ultimo = ora;
      aggiorna(
        [...target]
          .map((c, i) => (c === " " || i / target.length < p * 1.2 - 0.2 ? c : SIMBOLI[Math.floor(Math.random() * SIMBOLI.length)]))
          .join(""),
      );
    }
    frame.current = requestAnimationFrame(passo);
  };
  frame.current = requestAnimationFrame(passo);
}

export default function TestoCifrato({ parole, intervallo, durata = 560, attivo = true, ingresso = false, className = "" }: Props) {
  const reduce = useReducedMotion();
  const [testo, setTesto] = useState(parole[0]);
  const indice = useRef(0);
  const frame = useRef(0);

  useEffect(() => {
    if (!attivo || reduce || (!intervallo && !ingresso)) return;
    cifra(parole[indice.current], durata, setTesto, frame);
    if (!intervallo) return;
    const id = setInterval(() => {
      indice.current = (indice.current + 1) % parole.length;
      cifra(parole[indice.current], durata, setTesto, frame);
    }, intervallo);
    return () => clearInterval(id);
  }, [intervallo, attivo, ingresso, reduce, parole, durata]);

  useEffect(() => {
    const f = frame;
    return () => cancelAnimationFrame(f.current);
  }, []);

  const alPassaggio = (e: PointerEvent) => {
    if (reduce || e.pointerType !== "mouse") return;
    cifra(parole[indice.current], durata, setTesto, frame);
  };

  const piuLunga = parole.reduce((a, b) => (b.length > a.length ? b : a));

  return (
    <span onPointerEnter={alPassaggio} className={`relative inline-block ${className}`}>
      <span className="sr-only">{parole[0]}</span>
      {/* La parola più lunga, invisibile, tiene ferma la larghezza mentre i simboli cambiano */}
      <span aria-hidden="true" className="invisible">
        {piuLunga}
      </span>
      <span aria-hidden="true" className="absolute inset-0">
        {testo}
      </span>
    </span>
  );
}
