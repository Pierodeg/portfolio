"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

type Props = { larghezza: number; altezza: number; children: ReactNode };

/** Disegna i figli a misura fissa e li scala per riempire la larghezza disponibile */
export default function Palco({ larghezza, altezza, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const dentroRef = useRef<HTMLDivElement>(null);

  // La scala va sul DOM prima del disegno: chi legge la posa appena montata (le particelle di Cosa faccio) la trova già a misura
  useLayoutEffect(() => {
    const el = ref.current;
    const dentro = dentroRef.current;
    if (!el || !dentro) return;
    const applica = (w: number) => {
      const scala = w / larghezza;
      el.style.height = `${altezza * scala}px`;
      dentro.style.transform = `scale(${scala})`;
    };
    applica(el.clientWidth);
    const ro = new ResizeObserver(([e]) => applica(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [larghezza, altezza]);

  return (
    <div ref={ref} aria-hidden="true" className="relative w-full overflow-hidden" style={{ height: altezza }}>
      <div ref={dentroRef} className="absolute top-0 left-0 origin-top-left" style={{ width: larghezza, height: altezza }}>
        {children}
      </div>
    </div>
  );
}
