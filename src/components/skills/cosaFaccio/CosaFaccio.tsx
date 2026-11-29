"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import TestoCifrato from "@/components/TestoCifrato";
import EtichettaCifrata from "@/components/testi/EtichettaCifrata";
import TitoloParticelle from "@/components/testi/TitoloParticelle";
import AiAnimation from "../AiAnimation";
import AutomationAnimation from "../AutomationAnimation";
import { campionaDom } from "./campionaDom";
import { creaParticelle } from "./particelle";
import NastroScanner from "./scanner/NastroScanner";

type Competenza = { id: string; titolo: string; descrizione: string };
type Props = {
  competenze: readonly Competenza[];
  testi: { etichetta: string; titolo: string };
  /** Mostrato al posto della scena quando le animazioni sono ridotte */
  versioneStatica: ReactNode;
};

const ANIMAZIONI: Record<string, () => ReactNode> = {
  sviluppo: () => <NastroScanner />,
  ia: () => <AiAnimation ombra={false} />,
  automazioni: () => <AutomationAnimation />,
};
const MOBILE = 760;
// Visibile dall'alto fino a --rivela, con un bordo sfumato del 6%; a 1 si vede tutta
const SCOPRI = "linear-gradient(#000 calc(var(--rivela) * 106% - 6%), transparent calc(var(--rivela) * 106%))";
// Dove si trova chi scorre: sopra la sezione, su uno dei servizi, oltre la fine
type Stato = "sopra" | "sotto" | number;

/** Sezione Cosa faccio: un servizio alla volta guidato dallo scroll; nel passaggio l'animazione si sfalda in particelle */
export default function CosaFaccio({ competenze, testi, versioneStatica }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mostrato, setMostrato] = useState(0);
  // Cambia a ogni arrivo: l'animazione si rimonta e la sua storia riparte dall'inizio
  const [giro, setGiro] = useState(0);
  const [nitida, setNitida] = useState(false);
  const attuale = competenze[mostrato];
  const parole = useMemo(() => [attuale.titolo], [attuale]);
  const animazione = (ANIMAZIONI[attuale.id] ?? ANIMAZIONI.sviluppo)();
  // Da fare appena l'animazione rimontata ha eseguito i suoi effetti (il nastro, per esempio, mette le card al loro posto):
  // gli effetti dei figli girano prima di quelli di CosaFaccio
  const dopoGiro = useRef<(() => void) | null>(null);
  useEffect(() => {
    const azione = dopoGiro.current;
    dopoGiro.current = null;
    azione?.();
  }, [giro]);

  useEffect(() => {
    const [track, stage, box, canvas] = [trackRef.current, stageRef.current, boxRef.current, canvasRef.current];
    if (!track || !stage || !box || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = stage.clientWidth < MOBILE ? 7000 : 16000;
    const particelle = creaParticelle(canvas, n);
    const campiona = (ingressi: boolean) => campionaDom(box, canvas.getBoundingClientRect(), n, ingressi);
    let stato: Stato = "sopra";
    // Con i punti della foto di Chi sono (data-particelle="on", li muove la scena del busto) il primo servizio non si
    // costruisce da sé: si scopre mentre arrivano (data-arrivate) e, risalendo, sono loro a tornare alla foto.
    // Finché non è scoperto tutto il nastro resta fermo (data-comparsa): coincide con quello letto dalla scena
    const conFoto = () => box.dataset.particelle === "on";
    const arrivate = () => box.dataset.arrivate === "1";
    const onParticelle = () => {
      if (stato === 0 && conFoto()) setNitida(arrivate());
    };
    const onCampiona = () => {
      if (stato !== "sopra" && stato !== 0) return;
      setMostrato(0);
      dopoGiro.current = () => box.dispatchEvent(new Event("particelle-pronte"));
      setGiro((g) => g + 1);
    };
    box.addEventListener("particelle", onParticelle);
    box.addEventListener("particelle-campiona", onCampiona);

    const vaiA = (nuovo: Stato) => {
      const prima = stato;
      stato = nuovo;
      const daFoto = conFoto() && ((prima === "sopra" && nuovo === 0) || (prima === 0 && nuovo === "sopra"));
      // Ciò che si vede ora si sbriciola: la costruzione in corso o l'animazione nitida
      const verso = nuovo === "sopra" ? "su" : "giu";
      if (particelle.costruendo()) particelle.sbriciola(null, verso);
      else if (typeof prima === "number" && !daFoto) particelle.sbriciola(campiona(false), verso);
      setNitida(false);
      dopoGiro.current = null;
      if (typeof nuovo !== "number") return;
      setMostrato(nuovo);
      // Dalla foto non si rimonta: il nastro è fermo nella posa che i punti stanno disegnando
      if (daFoto) {
        setNitida(arrivate());
        return;
      }
      // Montata la nuova animazione, se ne legge la struttura e la si costruisce
      dopoGiro.current = () => {
        const origine = typeof prima === "number" ? "vicino" : prima === "sopra" ? "alto" : "basso";
        // Tra due servizi la nuova si costruisce dopo che la precedente ha iniziato a sbriciolarsi
        particelle.costruisci(
          campiona(true),
          origine,
          () => {
            if (stato !== nuovo) return;
            // Riparte da capo: è lo stesso momento che le particelle hanno disegnato
            setGiro((g) => g + 1);
            setNitida(true);
          },
          typeof prima === "number" ? 0.6 : 0,
        );
      };
      setGiro((g) => g + 1);
    };

    let lettura = 0;
    const leggiScroll = () => {
      lettura = 0;
      const r = track.getBoundingClientRect();
      const h = stage.clientHeight || 1;
      const p = Math.min(1, Math.max(0, -r.top / (r.height - h || 1)));
      const nuovo: Stato = r.top > h * 0.2 ? "sopra" : p > 0.965 ? "sotto" : Math.min(competenze.length - 1, Math.floor(p * competenze.length));
      if (nuovo !== stato) vaiA(nuovo);
    };
    const onScroll = () => {
      if (!lettura) lettura = requestAnimationFrame(leggiScroll);
    };
    const resizeObserver = new ResizeObserver(() => {
      particelle.resize();
      onScroll();
    });
    resizeObserver.observe(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    leggiScroll();

    return () => {
      cancelAnimationFrame(lettura);
      dopoGiro.current = null;
      box.removeEventListener("particelle", onParticelle);
      box.removeEventListener("particelle-campiona", onCampiona);
      window.removeEventListener("scroll", onScroll);
      resizeObserver.disconnect();
      particelle.dispose();
    };
  }, [competenze.length]);

  return (
    <>
      <div ref={trackRef} data-traccia-cosa className="h-[360svh] motion-reduce:hidden">
        {/* Desktop: testo a sinistra e animazione a destra; telefono: in colonna, centrati */}
        <div
          ref={stageRef}
          className="sticky top-0 h-svh overflow-hidden max-[760px]:flex max-[760px]:flex-col max-[760px]:justify-center max-[760px]:gap-8 max-[760px]:px-[6%] max-[760px]:pt-14"
        >
          <div className="absolute top-1/2 left-[7vw] w-[31vw] -translate-y-1/2 max-[760px]:static max-[760px]:w-auto max-[760px]:translate-y-0">
            <EtichettaCifrata testo={testi.etichetta} />
            <TitoloParticelle
              testo={testi.titolo}
              className="font-display text-[clamp(40px,5vw,80px)] leading-[0.95] font-bold tracking-[0.02em] uppercase"
            />
            <div aria-hidden="true" className="mt-8 max-[760px]:mt-5">
              <p className="font-mono text-xs tracking-[0.16em] text-fg-muted">
                {String(mostrato + 1).padStart(2, "0")} / {String(competenze.length).padStart(2, "0")}
              </p>
              <p className="mt-2 font-display text-[clamp(22px,2.4vw,36px)] leading-none font-bold uppercase">
                <TestoCifrato key={attuale.id} parole={parole} ingresso />
              </p>
              <p className="mt-4 max-w-md text-fg-muted max-[760px]:text-sm sm:text-lg">{attuale.descrizione}</p>
            </div>
            {/* Per screen reader: i servizi tutti insieme */}
            <ul className="sr-only">
              {competenze.map((c) => (
                <li key={c.id}>
                  {c.titolo}: {c.descrizione}
                </li>
              ))}
            </ul>
          </div>

          <div className="absolute top-1/2 right-[7vw] w-[min(52vw,calc(76svh*1.4))] -translate-y-1/2 max-[760px]:static max-[760px]:w-full max-[760px]:translate-y-0">
            {/* Riappare in dissolvenza ma sparisce di colpo: al suo posto restano le particelle.
                È anche il traguardo dei punti della foto di Chi sono (data-traguardo-foto): mentre arrivano,
                la scena del busto la scopre dall'alto con --rivela */}
            <div
              ref={boxRef}
              data-traguardo-foto
              className="[--rivela:1]"
              style={{ opacity: nitida ? 1 : 0, transition: nitida ? "opacity 500ms" : "none", maskImage: SCOPRI }}
            >
              <div key={giro}>{animazione}</div>
            </div>
          </div>

          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />
        </div>
      </div>

      <div className="hidden motion-reduce:block">{versioneStatica}</div>
    </>
  );
}
