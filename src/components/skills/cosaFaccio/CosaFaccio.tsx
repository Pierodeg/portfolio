"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import TestoCifrato from "@/components/TestoCifrato";
import EtichettaCifrata from "@/components/testi/EtichettaCifrata";
import TitoloParticelle from "@/components/testi/TitoloParticelle";
import AiAnimation from "../AiAnimation";
import AutomationAnimation from "../AutomationAnimation";
import { campionaDom } from "./campionaDom";
import { creaParticelle, PARTE } from "./particelle";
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
// Nei passaggi tra due servizi la vecchia si copre dall'alto fino a --via, la nuova si scopre fino a --entra
const COPRI = "linear-gradient(transparent calc(var(--via) * 106% - 6%), #000 calc(var(--via) * 106%))";
const ENTRA = "linear-gradient(#000 calc(var(--entra) * 106% - 6%), transparent calc(var(--entra) * 106%))";
// Metà del tratto di passaggio attorno a ogni confine tra due servizi, in frazione della traccia
const MEZZO = 0.07;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
// Dove si trova chi scorre: sopra la sezione, su uno dei servizi, oltre la fine
type Stato = "sopra" | "sotto" | number;
// Un'animazione montata nel riquadro: nei passaggi ce ne sono due, una sopra l'altra
type Strato = { chiave: number; servizio: number };

/** Sezione Cosa faccio: un servizio alla volta guidato dallo scroll; nel passaggio l'animazione si sfalda in particelle */
export default function CosaFaccio({ competenze, testi, versioneStatica }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Il servizio dei testi a sinistra
  const [mostrato, setMostrato] = useState(0);
  // Le animazioni montate: una nuova chiave le fa ripartire da capo. passa: nei passaggi, il servizio che se ne va
  const [strati, setStrati] = useState<Strato[]>([{ chiave: 0, servizio: 0 }]);
  const [passa, setPassa] = useState<number | null>(null);
  const [nitida, setNitida] = useState(false);
  const chiavi = useRef(0);
  const attuale = competenze[mostrato];
  const parole = useMemo(() => [attuale.titolo], [attuale]);
  // Da fare appena le animazioni montate hanno eseguito i loro effetti (il nastro, per esempio, mette le card al loro posto):
  // gli effetti dei figli girano prima di quelli di CosaFaccio
  const dopoMontaggio = useRef<(() => void) | null>(null);
  useEffect(() => {
    const azione = dopoMontaggio.current;
    dopoMontaggio.current = null;
    azione?.();
  }, [strati]);

  useEffect(() => {
    const [track, stage, box, canvas] = [trackRef.current, stageRef.current, boxRef.current, canvasRef.current];
    if (!track || !stage || !box || !canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = stage.clientWidth < MOBILE ? 7000 : 16000;
    const particelle = creaParticelle(canvas, n);
    const campiona = (ingressi: boolean) => campionaDom(box, canvas.getBoundingClientRect(), n, ingressi);
    // Un solo servizio, montato da capo
    const monta = (servizio: number) => setStrati([{ chiave: ++chiavi.current, servizio }]);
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
      dopoMontaggio.current = () => box.dispatchEvent(new Event("particelle-pronte"));
      monta(0);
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
      dopoMontaggio.current = null;
      if (typeof nuovo !== "number") return;
      setMostrato(nuovo);
      // Dalla foto non si rimonta: il nastro è fermo nella posa che i punti stanno disegnando
      if (daFoto) {
        setNitida(arrivate());
        return;
      }
      // Montata la nuova animazione, se ne legge la struttura e la si costruisce
      dopoMontaggio.current = () => {
        const origine = typeof prima === "number" ? "vicino" : prima === "sopra" ? "alto" : "basso";
        // Tra due servizi la nuova si costruisce dopo che la precedente ha iniziato a sbriciolarsi
        particelle.costruisci(
          campiona(true),
          origine,
          () => {
            if (stato !== nuovo) return;
            // Riparte da capo: è lo stesso momento che le particelle hanno disegnato
            monta(nuovo);
            setNitida(true);
          },
          typeof prima === "number" ? 0.6 : 0,
        );
      };
      monta(nuovo);
    };

    // Passaggio tra il servizio prima e prima + 1 guidato dallo scroll (s da 0 a 1): le due animazioni stanno ferme
    // una sopra l'altra, la vecchia si copre dall'alto mentre i suoi punti volano sulla nuova, che si scopre dietro di loro
    let passaggio: { prima: number; s: number; pronto: boolean } | null = null;
    const strato = (servizio: number) => box.querySelector<HTMLElement>(`[data-strato="${servizio}"]`);
    const mostraPassaggio = () => {
      if (!passaggio) return;
      const { prima, s, pronto } = passaggio;
      // Finché i punti non sono pronti la vecchia resta intera e la nuova nascosta
      strato(prima)?.style.setProperty("--via", String(pronto ? clamp(s / PARTE) : 0));
      strato(prima + 1)?.style.setProperty("--entra", String(pronto ? clamp((s - 0.5) / 0.5) : 0));
      if (pronto) particelle.disegnaPassaggio(s);
      setMostrato(s < 0.5 ? prima : prima + 1);
    };
    const entraPassaggio = (prima: number, s: number) => {
      const vivo = stato;
      passaggio = { prima, s, pronto: false };
      setPassa(prima);
      setStrati((st) => [...st, { chiave: ++chiavi.current, servizio: vivo === prima ? prima + 1 : prima }]);
      // Montata l'altra, si leggono le due pose: quella viva com'è, quella nuova con la sua dissolvenza d'ingresso già fatta
      dopoMontaggio.current = () => {
        const a = strato(prima);
        const b = strato(prima + 1);
        if (!passaggio || passaggio.prima !== prima || !a || !b) return;
        const rif = canvas.getBoundingClientRect();
        const r = box.getBoundingClientRect();
        particelle.passaggio(campionaDom(a, rif, n, vivo !== prima), campionaDom(b, rif, n, vivo !== prima + 1), r.top - rif.top, r.height);
        passaggio.pronto = true;
        mostraPassaggio();
      };
      mostraPassaggio();
    };
    // Uscendo dal tratto resta il servizio dal lato in cui si è ora (anche dopo un salto), e riparte
    const esciPassaggio = (oltre: boolean) => {
      if (!passaggio) return;
      const finale = oltre ? passaggio.prima + 1 : passaggio.prima;
      passaggio = null;
      dopoMontaggio.current = null;
      stato = finale;
      particelle.chiudiPassaggio();
      setPassa(null);
      setStrati((st) => st.filter((x) => x.servizio === finale));
      setMostrato(finale);
    };

    let lettura = 0;
    const leggiScroll = () => {
      lettura = 0;
      const r = track.getBoundingClientRect();
      const h = stage.clientHeight || 1;
      const p = clamp(-r.top / (r.height - h || 1));
      const quanti = competenze.length;
      const dentro = r.top <= h * 0.2;
      // Tratto di passaggio attorno al confine più vicino
      const confine = Math.round(p * quanti);
      const s = (p - confine / quanti + MEZZO) / (2 * MEZZO);
      const nelTratto = dentro && confine > 0 && confine < quanti && s > 0 && s < 1;
      if (passaggio) {
        if (nelTratto && passaggio.prima === confine - 1) {
          passaggio.s = s;
          mostraPassaggio();
          return;
        }
        esciPassaggio(dentro && p > (passaggio.prima + 1) / quanti);
      }
      // Si entra nel tratto da uno dei due servizi, a riposo; con un salto o una costruzione in corso vale il cambio a tempo
      if (nelTratto && (stato === confine - 1 || stato === confine) && particelle.libero()) {
        entraPassaggio(confine - 1, s);
        return;
      }
      const nuovo: Stato = !dentro ? "sopra" : p > 0.965 ? "sotto" : Math.min(quanti - 1, Math.floor(p * quanti));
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
      dopoMontaggio.current = null;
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
              className="grid [--rivela:1]"
              style={{ opacity: nitida ? 1 : 0, transition: nitida ? "opacity 500ms" : "none", maskImage: SCOPRI }}
            >
              {strati.map((st) => (
                <div
                  key={st.chiave}
                  data-strato={st.servizio}
                  data-comparsa={passa === null ? undefined : "1"}
                  className="[grid-area:1/1] [--entra:0] [--via:0]"
                  style={passa === null ? undefined : { maskImage: st.servizio === passa ? COPRI : ENTRA }}
                >
                  {(ANIMAZIONI[competenze[st.servizio].id] ?? ANIMAZIONI.sviluppo)()}
                </div>
              ))}
            </div>
          </div>

          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />
        </div>
      </div>

      <div className="hidden motion-reduce:block">{versioneStatica}</div>
    </>
  );
}
