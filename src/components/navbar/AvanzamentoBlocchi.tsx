"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";

const CELLE = 12;

// Avanzamento della lettura: una fila di blocchi che si riempiono dal basso, uno dopo l'altro
export default function AvanzamentoBlocchi() {
  const { scrollYProgress } = useScroll();
  const [avanzamento, setAvanzamento] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setAvanzamento(v * CELLE));

  return (
    <span aria-hidden="true" className="flex items-end gap-[3px]">
      {Array.from({ length: CELLE }, (_, i) => {
        const pieno = Math.min(1, Math.max(0, avanzamento - i));
        return (
          <i key={i} className="relative block h-3 w-[5px] overflow-hidden bg-fg/12">
            <i className="absolute inset-0 origin-bottom bg-accent" style={{ transform: `scaleY(${pieno})` }} />
          </i>
        );
      })}
    </span>
  );
}
