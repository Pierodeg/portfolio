"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type Stato = "attesa" | "copre" | "fatto";

/**
 * Testo in cui le parti tra [[ ]] vengono evidenziate quando entrano nello schermo:
 * una barra viola le copre da sinistra, poi si ritira a destra lasciandole colorate
 */
export default function TestoEvidenziato({ testo }: { testo: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const visibile = useInView(ref, { once: true, amount: 0.8 });
  const [stato, setStato] = useState<Stato>("attesa");

  useEffect(() => {
    if (!visibile) return;
    if (reduce) {
      const raf = requestAnimationFrame(() => setStato("fatto"));
      return () => cancelAnimationFrame(raf);
    }
    const copri = setTimeout(() => setStato("copre"), 300);
    const scopri = setTimeout(() => setStato("fatto"), 950);
    return () => {
      clearTimeout(copri);
      clearTimeout(scopri);
    };
  }, [visibile, reduce]);

  const parti = testo.split(/\[\[(.+?)\]\]/);

  return (
    <span ref={ref}>
      {parti.map((parte, i) =>
        i % 2 ? (
          <mark
            key={i}
            data-stato={stato}
            className="-mx-[0.12em] rounded-[2px] bg-transparent bg-no-repeat px-[0.12em] text-inherit box-decoration-clone transition-[background-size,color] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] [background-image:linear-gradient(var(--accent),var(--accent))] [background-position:left_center] [background-size:0%_100%] data-[stato=copre]:text-surface data-[stato=copre]:[background-size:100%_100%] data-[stato=fatto]:text-accent data-[stato=fatto]:underline data-[stato=fatto]:decoration-accent/40 data-[stato=fatto]:underline-offset-4 data-[stato=fatto]:[background-position:right_center]"
          >
            {parte}
          </mark>
        ) : (
          parte
        ),
      )}
    </span>
  );
}
