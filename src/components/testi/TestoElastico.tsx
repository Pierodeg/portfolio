"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

type Props = {
  testo: string;
  /** sottile: lettere sottili e strette a riposo (titoli grandi); normale: lettere come il resto dei titoli */
  variante?: "sottile" | "normale";
};

// Valori degli assi di Tektur: peso 400-900, larghezza 75-100
const BASE = { sottile: { wght: 400, wdth: 75 }, normale: { wght: 700, wdth: 88 } };
const PICCO = { wght: 900, wdth: 100 };
const assi = (wght: number, wdth: number) => `'wght' ${wght}, 'wdth' ${wdth}`;

/** Al passaggio del mouse le lettere vicine al cursore si allargano e ingrassano (solo con il mouse) */
export default function TestoElastico({ testo, variante = "normale" }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const base = BASE[variante];

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || !window.matchMedia("(pointer: fine)").matches) return;
    const lettere = [...el.querySelectorAll<HTMLElement>("[data-lettera]")];
    const raggio = parseFloat(getComputedStyle(el).fontSize) * 2.5;
    let mouseX: number | null = null;
    let frame = 0;

    const disegna = () => {
      // Prima tutte le letture, poi tutte le scritture: un solo ricalcolo del layout per fotogramma
      const centri = lettere.map((s) => {
        const b = s.getBoundingClientRect();
        return b.left + b.width / 2;
      });
      lettere.forEach((s, i) => {
        let k = 0;
        if (mouseX !== null) {
          k = Math.max(0, 1 - Math.abs(centri[i] - mouseX) / raggio);
          k = k * k * (3 - 2 * k);
        }
        s.style.fontVariationSettings = assi(base.wght + (PICCO.wght - base.wght) * k, base.wdth + (PICCO.wdth - base.wdth) * k);
      });
      frame = 0;
    };
    const aggiorna = () => {
      if (!frame) frame = requestAnimationFrame(disegna);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseX = e.clientX;
      aggiorna();
    };
    const onLeave = () => {
      mouseX = null;
      aggiorna();
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce, base]);

  return (
    <span ref={ref} style={{ fontVariationSettings: assi(base.wght, base.wdth) }}>
      <span className="sr-only">{testo}</span>
      {testo.split(" ").map((parola, i) => (
        <span key={i} aria-hidden="true">
          {i > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {[...parola].map((c, j) => (
              <span key={j} data-lettera className="inline-block transition-[font-variation-settings] duration-150">
                {c}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
