"use client";

import type { PointerEvent, ReactNode } from "react";
import { useRef } from "react";

type Props = {
  titolo: string;
  descrizione: string;
  /** Su desktop mette l'animazione a sinistra e il testo a destra */
  invertita?: boolean;
  children: ReactNode;
};

const INCLINAZIONE = 2.5;
// Vetro liquido neutro, con riflesso lucido in alto
const VETRO = [
  "radial-gradient(120% 70% at 15% -10%, rgb(255 255 255 / 0.85), rgb(255 255 255 / 0) 55%)",
  "linear-gradient(160deg, rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.28))",
].join(", ");

export default function SkillCard({ titolo, descrizione, invertita = false, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Riflesso che segue il cursore e leggera inclinazione 3D, solo con il mouse
  const muovi = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.transform = `perspective(1400px) rotateX(${(0.5 - y) * INCLINAZIONE}deg) rotateY(${(x - 0.5) * INCLINAZIONE}deg)`;
  };
  const esci = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <div ref={ref} onPointerMove={muovi} onPointerLeave={esci} className="group relative rounded-[28px] transition-transform duration-300 ease-out">
      <article
        className={`relative grid h-full overflow-hidden rounded-[28px] border border-white/80 shadow-[0_30px_60px_-36px_rgb(11_11_16/0.28),inset_0_1px_0_rgb(255_255_255/0.95)] backdrop-blur-2xl backdrop-saturate-[1.6] md:min-h-[480px] ${invertita ? "md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)]" : "md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]"}`}
        style={{ background: VETRO }}
      >
        {/* Riflesso lucido curvo in alto */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[6%] top-px h-[38%] rounded-b-[50%]"
          style={{ background: "linear-gradient(rgb(255 255 255 / 0.55), rgb(255 255 255 / 0))" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), rgb(255 255 255 / 0.55), transparent 60%)",
          }}
        />
        <div className={`relative flex items-center p-3 sm:p-5 ${invertita ? "md:order-first" : "md:order-last"}`}>
          <div className="w-full">{children}</div>
        </div>
        <div className="relative flex flex-col justify-center px-6 pt-4 pb-8 sm:px-10 md:py-12">
          <h3 className="font-display text-2xl font-bold tracking-[0.02em] uppercase sm:text-3xl lg:text-4xl">{titolo}</h3>
          <p className="mt-4 max-w-md text-fg-muted sm:text-lg">{descrizione}</p>
        </div>
      </article>
    </div>
  );
}
