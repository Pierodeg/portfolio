"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = { larghezza: number; altezza: number; children: ReactNode };

/** Disegna i figli a misura fissa e li scala per riempire la larghezza disponibile */
export default function Palco({ larghezza, altezza, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [scala, setScala] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScala(e.contentRect.width / larghezza));
    ro.observe(el);
    return () => ro.disconnect();
  }, [larghezza]);

  return (
    <div ref={ref} aria-hidden="true" className="relative w-full overflow-hidden" style={{ height: altezza * scala }}>
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: larghezza, height: altezza, transform: `scale(${scala})` }}>
        {children}
      </div>
    </div>
  );
}
