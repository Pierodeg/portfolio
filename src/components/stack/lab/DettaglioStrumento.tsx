"use client";

import { useEffect, useMemo, useState } from "react";
import { disegnaPoster, type Strumento } from "./poster";

type Props = {
  strumento: Strumento;
  indice: number;
  testi: { strumento: string; chiudi: string };
  onChiudi: () => void;
};

const EASE = "cubic-bezier(0.77,0,0.18,1)";
// Ritardo di ogni blocco scuro sopra l'immagine: sparisce a caso tra 300 e 1000 ms
const RITARDI = Array.from({ length: 35 }, (_, i) => 300 + ((i * 7919 + 131) % 701));

/** Scheda a tutto schermo di uno strumento: si apre dal centro, l'immagine si scopre a blocchi */
export default function DettaglioStrumento({ strumento, indice, testi, onChiudi }: Props) {
  const [aperta, setAperta] = useState(false);
  const immagine = useMemo(() => disegnaPoster(strumento, indice).toDataURL("image/webp", 0.9), [strumento, indice]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setAperta(true));
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && chiudi();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      html.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chiudi() {
    setAperta(false);
    window.setTimeout(onChiudi, 700);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="strumento-titolo"
      data-tone="dark"
      className="fixed inset-0 z-70 grid items-center gap-10 overflow-y-auto bg-[rgb(11_11_16/0.92)] px-[6vw] py-20 text-fg md:grid-cols-2"
      style={{ clipPath: aperta ? "inset(0)" : "inset(50% 0 50% 0)", transition: `clip-path 0.7s ${EASE}` }}
    >
      <button
        type="button"
        onClick={chiudi}
        className="absolute top-6 right-6 font-mono text-[max(9px,0.74vw)] tracking-[0.04em] uppercase transition-colors hover:text-accent"
      >
        {testi.chiudi}
      </button>

      <div className="relative mx-auto aspect-[0.68] h-[70vh] max-w-full overflow-hidden rounded-[0.6vw] max-md:h-auto max-md:w-[70vw]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={immagine} alt="" className="size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5 grid-rows-7">
          {RITARDI.map((r, i) => (
            <span
              key={i}
              className="bg-[#0b0b0f] transition-opacity duration-150"
              style={{ opacity: aperta ? 0 : 1, transitionDelay: aperta ? `${r}ms` : "0ms" }}
            />
          ))}
        </div>
      </div>

      <div className="font-mono">
        <p className="text-[max(9px,0.74vw)] tracking-[0.04em] text-fg-muted uppercase">
          {testi.strumento} · {strumento.categoria}
        </p>
        <h3 id="strumento-titolo" className="mt-4 text-[max(36px,4.5vw)] leading-none tracking-[0.02em] uppercase">
          {strumento.nome}
        </h3>
        <p className="mt-8 max-w-[44ch] leading-[1.7] text-fg-muted">{strumento.descrizione}</p>
        {strumento.contesto && (
          <p className="mt-6 max-w-[44ch] text-[max(11px,0.8vw)] tracking-[0.04em] text-accent uppercase">
            <span aria-hidden="true">→ </span>
            {strumento.contesto}
          </p>
        )}
      </div>
    </div>
  );
}
