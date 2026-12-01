"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import EtichettaCifrata from "@/components/testi/EtichettaCifrata";
import DettaglioStrumento from "./DettaglioStrumento";
import type { Strumento } from "./poster";

type Testi = {
  etichetta: string;
  titolo: string;
  lab: {
    lista: string;
    griglia: string;
    piede: string;
    descrizione: string;
    marchio: string;
    suoni: string;
    strumento: string;
    chiudi: string;
    colori: readonly string[];
  };
};
type Props = {
  strumenti: readonly Strumento[];
  testi: Testi;
  /** Mostrato al posto della galleria quando le animazioni sono ridotte */
  versioneStatica: ReactNode;
};
type Scena = { dispose: () => void; griglia: (on: boolean) => void; palette: (i: number) => void; suoni: (on: boolean) => void };

const piccolo = "font-mono text-[max(9px,0.74vw)] tracking-[0.04em] uppercase";
// Linea sotto i link che si allarga da sinistra
const sottolinea =
  "relative after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-450 after:ease-[cubic-bezier(.16,1,.3,1)] hover:after:origin-left hover:after:scale-x-100";

/** Sezione Stack: galleria curva di card in WebGL con bordi di vetro, guidata dallo scroll */
export default function StackLab({ strumenti, testi, versioneStatica }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const etichetteRef = useRef<HTMLDivElement>(null);
  const titoloRef = useRef<HTMLParagraphElement>(null);
  const regolaRef = useRef<HTMLDivElement>(null);
  const taccaRef = useRef<HTMLSpanElement>(null);
  const scenaRef = useRef<Scena | null>(null);
  const [aperto, setAperto] = useState<number | null>(null);
  const [griglia, setGriglia] = useState(false);
  const [suoni, setSuoni] = useState(false);
  const [colore, setColore] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let annullato = false;
    import("./scenaStack").then(({ creaStack }) => {
      const [track, stage, canvas, etichette, titolo, regola, tacca] = [
        trackRef.current,
        stageRef.current,
        canvasRef.current,
        etichetteRef.current,
        titoloRef.current,
        regolaRef.current,
        taccaRef.current,
      ];
      if (annullato || !track || !stage || !canvas || !etichette || !titolo || !regola || !tacca) return;
      scenaRef.current = creaStack({ track, stage, canvas, etichette, titolo, regola, tacca }, [...strumenti], { onApri: setAperto });
    });
    return () => {
      annullato = true;
      scenaRef.current?.dispose();
      scenaRef.current = null;
    };
  }, [strumenti]);

  const cambiaVista = (g: boolean) => {
    setGriglia(g);
    scenaRef.current?.griglia(g);
  };

  return (
    <>
      {/* Sul telefono parte più in basso di quanto sporge la luce: tra l'ultimo progetto e la luce resta del nero */}
      <div
        ref={trackRef}
        className="h-[400svh] motion-reduce:hidden max-[760px]:mt-[calc(var(--sfuma)+24px)]"
        style={{ "--sfuma": "clamp(80px, 13svh, 140px)" } as CSSProperties}
      >
        <div ref={stageRef} className="sticky top-0 h-svh touch-pan-y text-fg select-none">
          <h2 className="sr-only">{testi.titolo}</h2>
          {/* Più alto della sezione: sopra e sotto la luce sfuma nel nero delle sezioni vicine */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-(--sfuma) block h-[calc(100%+2*var(--sfuma))] w-full"
          />
          <div ref={etichetteRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />

          <div className="absolute top-24 left-8 max-[760px]:left-[6%]">
            <EtichettaCifrata testo={testi.etichetta} />
          </div>
          {/* Cosa si sta guardando: desktop al centro della riga in alto, telefono a metà tra quella riga e le card */}
          <p
            className={`pointer-events-none absolute inset-x-0 top-24 mx-auto max-w-[min(40rem,88vw)] text-center ${piccolo} max-[760px]:top-[calc(35px+13%)]`}
          >
            {testi.lab.descrizione}
          </p>
          <div className={`absolute top-24 right-8 flex gap-1 max-[760px]:right-[6%] ${piccolo}`}>
            <button type="button" onClick={() => cambiaVista(false)} className={`${sottolinea} ${griglia ? "text-fg-muted" : ""}`}>
              {testi.lab.lista}
            </button>
            <span className="text-fg-muted">/</span>
            <button type="button" onClick={() => cambiaVista(true)} className={`${sottolinea} ${griglia ? "" : "text-fg-muted"}`}>
              {testi.lab.griglia}
            </button>
          </div>

          {/* Titolo che si cifra mentre il nastro scorre e si ferma sul nome della card al centro */}
          <p
            ref={titoloRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[85.7%] left-[29%] -translate-y-1/2 font-mono text-[min(4.5vw,calc(70vw/(var(--n,8)*0.62)))] leading-none tracking-[0.02em] whitespace-pre transition-opacity max-[760px]:top-[82%] max-[760px]:left-[6%] max-[760px]:text-[min(10vw,calc(88vw/(var(--n,8)*0.62)))]"
          />
          <div
            ref={regolaRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[89.7%] left-[57.1%] h-px w-[13.8%] bg-[rgb(231_228_238/0.5)] max-[760px]:top-[89%] max-[760px]:left-[6%] max-[760px]:w-1/2"
          >
            <span
              ref={taccaRef}
              className="absolute -top-[3px] left-0 h-[7px] w-px bg-fg transition-[left] duration-600 ease-[cubic-bezier(.16,1,.3,1)]"
            />
          </div>

          {/* Piede: suoni, testo, marchio e colori del fondo */}
          <div className={`pointer-events-none absolute inset-x-0 bottom-[2.1%] ${piccolo}`}>
            <button
              type="button"
              aria-pressed={suoni}
              onClick={() => {
                setSuoni(!suoni);
                scenaRef.current?.suoni(!suoni);
              }}
              className={`pointer-events-auto absolute bottom-0 left-[1.1%] flex items-center gap-1.5 max-[760px]:left-[6%] ${sottolinea}`}
            >
              <svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                <path d="M1 3.5h2l3-2.5v8L3 6.5H1z" fill="currentColor" />
                {suoni && <path d="M8 3c.8.8.8 3.2 0 4M9.8 1.5c1.6 1.6 1.6 5.4 0 7" />}
              </svg>
              {testi.lab.suoni}
            </button>
            <span className="absolute bottom-0 left-[29.1%] text-fg-muted max-[760px]:hidden">{testi.lab.piede}</span>
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2">{testi.lab.marchio}</span>
            <ul className="pointer-events-auto absolute right-[1%] bottom-0 text-right text-[max(8px,0.66vw)] leading-[1.18] max-[760px]:right-[6%]">
              {testi.lab.colori.map((c, i) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => {
                      setColore(i);
                      scenaRef.current?.palette(i);
                    }}
                    className={`uppercase transition-opacity ${i === colore ? "opacity-100" : "opacity-60 hover:opacity-90"}`}
                  >
                    {i === colore && "▪ "}
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Per tastiera e screen reader: le card come pulsanti veri */}
          <ul className="sr-only">
            {strumenti.map((s, i) => (
              <li key={s.nome}>
                <button type="button" onClick={() => setAperto(i)}>
                  {s.nome}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="hidden motion-reduce:block">{versioneStatica}</div>

      {aperto !== null && (
        <DettaglioStrumento strumento={strumenti[aperto]} indice={aperto} testi={testi.lab} onChiudi={() => setAperto(null)} />
      )}
    </>
  );
}
