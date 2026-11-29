"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TestoCifrato from "@/components/TestoCifrato";
import type { sito } from "@/content/sito";
import AnelloCaricamento from "./AnelloCaricamento";
import { decodificaPunti } from "./decodifica";
import { segnalaBustoPronto } from "./segnale";

const URL_PUNTI = "/punti/busto.bin";
// Dimensione indicativa del file, usata se il server non dice quanto è grande
const BYTE_ATTESI = 800_000;

type Fase = "carico" | "pronto" | "errore";

async function scaricaConProgresso(url: string, onProgresso: (p: number) => void) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Download fallito: ${res.status}`);
  const totale = Number(res.headers.get("Content-Length")) || 0;
  const reader = res.body.getReader();
  const pezzi: Uint8Array[] = [];
  let ricevuti = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    pezzi.push(value);
    ricevuti += value.length;
    onProgresso(totale ? ricevuti / totale : Math.min(0.95, ricevuti / BYTE_ATTESI));
  }
  const out = new Uint8Array(ricevuti);
  let o = 0;
  for (const p of pezzi) {
    out.set(p, o);
    o += p.length;
  }
  return out.buffer;
}

const blocco =
  "absolute top-1/2 flex -translate-y-[calc(50%-10px)] flex-col gap-2 opacity-0 transition-[opacity,translate] duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[fase=pronto]:-translate-y-1/2 group-data-[fase=pronto]:opacity-100 group-data-[fase=errore]:opacity-100 motion-reduce:transition-none max-[700px]:top-24 max-[700px]:translate-y-[10px] max-[700px]:group-data-[fase=pronto]:translate-y-0";
const etichetta = "m-0 font-mono text-[10px] tracking-[0.16em] text-accent uppercase";

// Testi e bottone svaniscono nel primo tratto della transizione a particelle
const opacitaUscita = (p: number) => 1 - Math.min(1, Math.max(0, (p - 0.02) / 0.15));

export default function BustoHero({ testi }: { testi: (typeof sito)["hero"] }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [progresso, setProgresso] = useState(0);
  const [fase, setFase] = useState<Fase>("carico");
  const overlayRef = useRef<HTMLDivElement>(null);
  const corniceRef = useRef<HTMLDivElement>(null);
  const nomeParole = useMemo(() => [testi.nome], [testi.nome]);

  useEffect(() => {
    let annullato = false;
    let scena: { dispose: () => void } | null = null;

    (async () => {
      try {
        const [{ creaScena }, buffer] = await Promise.all([
          import("./scena"),
          scaricaConProgresso(URL_PUNTI, (p) => !annullato && setProgresso(p)),
        ]);
        if (annullato) return;
        const dati = decodificaPunti(buffer);
        setProgresso(1);
        const ridotto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!ridotto) await new Promise((r) => setTimeout(r, 380));
        const area = areaRef.current;
        if (annullato || !stageRef.current || !corniceRef.current || !area?.parentElement) return;
        scena = creaScena(stageRef.current, corniceRef.current, area, area.parentElement, dati, {
          ridotto,
          foto: document.querySelector<HTMLImageElement>("[data-foto-busto]"),
          cosa: document.querySelector<HTMLElement>("[data-traguardo-foto]"),
          onPronto: () => {
            setFase("pronto");
            segnalaBustoPronto();
          },
          onProgresso: (p) => {
            const el = overlayRef.current;
            if (!el) return;
            const o = opacitaUscita(p);
            el.style.opacity = String(o);
            el.style.visibility = o < 0.01 ? "hidden" : "visible";
          },
        });
      } catch (err) {
        console.error(err);
        if (!annullato) {
          setFase("errore");
          segnalaBustoPronto();
        }
      }
    })();

    return () => {
      annullato = true;
      scena?.dispose();
    };
  }, []);

  return (
    // Resta fermo (sticky) mentre la sezione scorre: in quel tratto il busto si scioglie in particelle.
    // È alto uno schermo più la fascia sotto, così le particelle possono scendere dentro la fascia
    <div
      ref={areaRef}
      data-fase={fase}
      className="group sticky top-0 h-[calc(100svh+var(--banda))] w-full cursor-crosshair touch-pan-y select-none data-[fase=pronto]:cursor-none"
    >
      <div ref={stageRef} aria-hidden="true" className="absolute inset-0" />

      {/* Cornice: la parte alta, grande come lo schermo, dove stanno loader e testi */}
      <div ref={corniceRef} className="pointer-events-none absolute inset-x-0 top-0 h-svh">
        <AnelloCaricamento progresso={progresso} errore={fase === "errore"} testi={testi.caricamento} />

        <div ref={overlayRef} className="absolute inset-0">
        <div className={`${blocco} left-[clamp(20px,4vw,64px)]`}>
          <p className={etichetta}>{testi.etichette.nome}</p>
          <h1 className="m-0 max-w-[9em] font-display text-[clamp(22px,2.6vw,40px)] leading-[1.02] font-bold tracking-[0.02em] uppercase max-[700px]:text-lg">
            <TestoCifrato parole={nomeParole} intervallo={7000} durata={1600} attivo={fase === "pronto"} />
          </h1>
        </div>
        <div className={`${blocco} right-[clamp(20px,4vw,64px)] items-end text-right delay-120`}>
          <p className={etichetta}>{testi.etichette.ruolo}</p>
          <p className="m-0 font-mono text-[clamp(12px,1vw,15px)] tracking-[0.08em] uppercase max-[700px]:text-[10px]">
            <TestoCifrato parole={testi.ruoli} intervallo={5200} durata={1500} attivo={fase === "pronto"} />
          </p>
        </div>

        <p className="absolute bottom-[22px] left-1/2 m-0 -translate-x-1/2 translate-y-[10px] font-mono text-[11px] tracking-[0.12em] whitespace-nowrap uppercase opacity-0 transition-[opacity,translate] delay-500 duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[fase=pronto]:translate-y-0 group-data-[fase=pronto]:opacity-45 motion-reduce:transition-none">
          {testi.suggerimento}
        </p>

        </div>
      </div>
    </div>
  );
}
