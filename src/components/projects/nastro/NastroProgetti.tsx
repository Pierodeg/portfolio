"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { scorriA } from "@/components/scorrimento/scorrimento";
import EtichettaCifrata from "@/components/testi/EtichettaCifrata";
import type { CardNastro } from "./scenaNastro";

type Testi = {
  etichetta: string;
  intro: string;
  nastro: { titolo: readonly string[]; descrizione: string; categorie: readonly string[]; tutti: string };
};

type Props = {
  progetti: CardNastro[];
  testi: Testi;
  /** Mostrato al posto del nastro quando le animazioni sono ridotte */
  versioneStatica: ReactNode;
};

const titoloRiga =
  "absolute inset-x-0 font-display text-[clamp(40px,6.7vw,130px)] max-[760px]:text-[18vw] leading-none font-bold tracking-[-0.02em] whitespace-nowrap text-center uppercase will-change-transform";
const mono = "font-mono text-[11.5px] tracking-[0.06em] uppercase";
// Ancora della griglia finale: ci porta "Tutti i progetti" della pagina progetto (/#tutti-i-progetti)
const GRIGLIA = "tutti-i-progetti";
// Tornando indietro da un progetto si riparte dalla griglia, non dall'inizio del nastro
const segnaRitorno = () => window.history.replaceState(null, "", `#${GRIGLIA}`);

/** Sezione Progetti: titolo che scorre, nastro di card in 3D e griglia finale, tutto guidato dallo scroll */
export default function NastroProgetti({ progetti, testi, versioneStatica }: Props) {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const l1Ref = useRef<HTMLDivElement>(null);
  const l2Ref = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLParagraphElement>(null);
  const etichettaRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const nomeRef = useRef<HTMLDivElement>(null);
  const piedeRef = useRef<HTMLDivElement>(null);
  const didascalia = testi.intro.replace(/\[\[|\]\]/g, "");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let annullato = false;
    let scena: { dispose: () => void } | null = null;
    import("./scenaNastro").then(({ creaNastro }) => {
      const track = trackRef.current;
      const stage = stageRef.current;
      const canvas = canvasRef.current;
      const l1 = l1Ref.current;
      const l2 = l2Ref.current;
      const cap = capRef.current;
      const rule = ruleRef.current;
      const nome = nomeRef.current;
      const piede = piedeRef.current;
      if (annullato || !track || !stage || !canvas || !l1 || !l2 || !cap || !rule || !nome || !piede) return;
      const intro = [etichettaRef.current].filter((e): e is HTMLDivElement => e !== null);
      scena = creaNastro({ track, stage, canvas, l1, l2, cap, intro, rule, nome, piede }, progetti, (slug) => {
        segnaRitorno();
        router.push(`/progetti/${slug}`);
      });
      // Scritte di nuovo visibili: la scena le ha già messe al loro posto
      for (const e of [l1, l2, cap, ...intro]) e.style.visibility = "";
    });
    return () => {
      annullato = true;
      scena?.dispose();
    };
  }, [progetti, router]);

  // Con /#tutti-i-progetti resta sulla griglia anche se la sosta di Chi sono allunga la pagina dopo, finché non si scorre (max 5 s)
  useLayoutEffect(() => {
    const ancora = document.getElementById(GRIGLIA);
    if (window.location.hash !== `#${GRIGLIA}` || !ancora) return;
    // Fino alla scena le scritte sarebbero nella posa iniziale
    for (const e of [l1Ref.current, l2Ref.current, capRef.current, etichettaRef.current]) if (e) e.style.visibility = "hidden";
    const eventi = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const tieni = () => {
      const y = ancora.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" });
      frame = requestAnimationFrame(tieni);
    };
    let frame = 0;
    tieni();
    const lascia = () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      for (const e of eventi) window.removeEventListener(e, lascia);
    };
    const timer = window.setTimeout(lascia, 5000);
    for (const e of eventi) window.addEventListener(e, lascia, { passive: true });
    return lascia;
  }, []);

  // "Tutti i progetti" porta alla fine della sezione, dove le card sono in griglia
  const vaiAllaGriglia = () => {
    const t = trackRef.current;
    if (!t) return;
    const fine = t.getBoundingClientRect().top + window.scrollY + t.offsetHeight - window.innerHeight;
    scorriA(fine);
  };

  return (
    <>
      {/* La scena la accorcia fin dove atterra l'ultima card */}
      <div ref={trackRef} className="h-[500svh] motion-reduce:hidden">
        <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden [--didascalia:clamp(9px,0.74vw,13px)]">
          {/* Le righe si aprono quanto basta perché la didascalia (2 righe) stia tra le lettere */}
          <h2 aria-label={testi.nastro.titolo.join(" ")}>
            <div
              ref={l1Ref}
              aria-hidden="true"
              className={`${titoloRiga} top-[calc(50%-0.85em-1.3*var(--didascalia)-3px)]`}
              style={{ transform: "translate3d(-50vw,34vh,0)" }}
            >
              <span className="mr-[15vw] inline-block">{testi.nastro.titolo[0]}</span>
            </div>
            <div
              ref={l2Ref}
              aria-hidden="true"
              className={`${titoloRiga} top-[calc(50%-0.125em+1.3*var(--didascalia)+3px)]`}
              style={{ transform: "translate3d(50vw,34vh,0)" }}
            >
              <span className="ml-[15vw] inline-block">{testi.nastro.titolo[1]}</span>
            </div>
          </h2>
          <p
            ref={capRef}
            className="absolute top-1/2 left-1/2 w-[15em] text-center text-(length:--didascalia) leading-[1.3] font-medium tracking-[0.03em] uppercase"
            style={{ transform: "translate(-50%,calc(-50% + 34vh))" }}
          >
            {didascalia}
          </p>

          <div ref={ruleRef} aria-hidden="true" className="absolute inset-x-[3.5vw] top-1/2 h-px origin-left scale-x-0 bg-line" />

          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block h-full w-full" />

          <div ref={etichettaRef} className="absolute top-24 left-8 max-[760px]:left-[18px]">
            <EtichettaCifrata testo={testi.etichetta} />
          </div>

          {/* Sul telefono descrizione e link in colonna, centrati e nello stesso font */}
          <div
            ref={piedeRef}
            className="pointer-events-none absolute inset-x-8 bottom-[26px] grid grid-cols-[1fr_auto_1fr] items-end text-[12.5px] leading-[1.35] max-[760px]:inset-x-[18px] max-[760px]:bottom-[18px] max-[760px]:grid-cols-1 max-[760px]:justify-items-center max-[760px]:gap-y-2.5 max-[760px]:text-center"
          >
            <p className="max-w-[21em] max-[760px]:max-w-none max-[760px]:font-mono max-[760px]:text-[11.5px] max-[760px]:tracking-[0.06em] max-[760px]:text-balance max-[760px]:uppercase">
              {testi.nastro.descrizione}
            </p>
            <p className={`${mono} max-[760px]:hidden`}>
              {testi.nastro.categorie.map((c, i) => (
                <span key={c}>
                  {i > 0 && <span className="mx-[0.9em] text-fg-muted">/</span>}
                  {c}
                </span>
              ))}
            </p>
            <button
              type="button"
              onClick={vaiAllaGriglia}
              className={`${mono} pointer-events-auto flex items-center gap-3 justify-self-end transition-colors max-[760px]:justify-self-center after:h-px after:w-[22px] after:bg-fg after:content-[''] hover:text-accent`}
            >
              {testi.nastro.tutti}
            </button>
          </div>

          <div
            ref={nomeRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 rounded-full bg-fg px-[11px] py-[6px] text-[11.5px] font-semibold tracking-[0.04em] whitespace-nowrap text-surface opacity-0 transition-opacity duration-150"
          />

          {/* Per tastiera e screen reader: le card del canvas come link veri */}
          <ul className="sr-only">
            {progetti.map((p) => (
              <li key={p.slug}>
                <Link href={`/progetti/${p.slug}`} onClick={segnaRitorno}>
                  {p.titolo}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Alto quanto lo schermo e in fondo alla sezione: la sua cima è il punto in cui le card sono in griglia */}
      <div
        id={GRIGLIA}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-svh motion-reduce:top-0 motion-reduce:bottom-auto"
      />
      <div className="hidden motion-reduce:block">{versioneStatica}</div>
    </>
  );
}
