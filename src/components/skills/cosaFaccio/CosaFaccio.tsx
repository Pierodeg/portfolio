"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  accompagnaA,
  bloccaScorrimento,
  dallUltimoGesto,
  inSalto,
  intercettaGesti,
  type Verso,
} from "@/components/scorrimento/scorrimento";
import TestoCifrato from "@/components/TestoCifrato";
import EtichettaCifrata from "@/components/testi/EtichettaCifrata";
import TitoloParticelle from "@/components/testi/TitoloParticelle";
import AiAnimation from "../AiAnimation";
import AutomationAnimation from "../AutomationAnimation";
import { campionaDom } from "./campionaDom";
import { creaParticelle, PARTE, scoperta } from "./particelle";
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
  ia: () => <AiAnimation ombra={false} comandoScritto />,
  automazioni: () => <AutomationAnimation />,
};
const MOBILE = 760;
// Visibile dall'alto fino a --rivela, con un bordo sfumato del 6%; a 1 si vede tutta
const SCOPRI = "linear-gradient(#000 calc(var(--rivela) * 106% - 6%), transparent calc(var(--rivela) * 106%))";
// Nei passaggi tra due servizi la vecchia si copre dall'alto fino a --via, la nuova si scopre fino a --entra
const COPRI = "linear-gradient(transparent calc(var(--via) * 106% - 6%), #000 calc(var(--via) * 106%))";
const ENTRA = "linear-gradient(#000 calc(var(--entra) * 106% - 6%), transparent calc(var(--entra) * 106%))";
// Fermate: dove si sosta sul primo e sull'ultimo servizio, in frazione della traccia; gli altri stanno in mezzo
const FERMATE = { prima: 0.22, ultima: 0.85 };
// Secondi del passaggio tra due servizi, del tratto tra la foto di Chi sono e il primo servizio, di quello tra l'ultimo
// servizio e Progetti, dell'aggancio a una fermata
const PASSAGGIO = 2.2;
const INGRESSO = 3;
const USCITA = 2;
const AGGANCIO = 0.5;
// Ms senza gesti prima di lasciare di nuovo la pagina: un gesto, inerzia compresa, vale una fermata
const PAUSA = 180;
const morbida = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
// Per l'ingresso mentre la pagina sta già scorrendo: parte senza fermarsi del tutto e frena all'arrivo
const avvio = (t: number) => (morbida(t) + Math.sin((Math.PI * t) / 2)) / 2;
const frenata = (t: number) => 1 - (1 - t) ** 3;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
// Dove si trova chi scorre: sopra la sezione, su uno dei servizi, oltre la fine
type Stato = "sopra" | "sotto" | number;
// Un'animazione montata nel riquadro: nei passaggi ce ne sono due, una sopra l'altra
type Strato = { chiave: number; servizio: number };

/**
 * Sezione Cosa faccio: un servizio per fermata. Da una fermata un gesto blocca la pagina e la porta da sola alla
 * successiva, mentre l'animazione si sfalda in particelle che compongono la nuova
 */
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
  // Le maschere del passaggio si mettono prima che si dipinga lo strato appena montato: niente lampi
  const maschere = useRef<(() => void) | null>(null);
  useLayoutEffect(() => maschere.current?.(), [strati, passa]);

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
    // Finché non è scoperto tutto il nastro resta fermo (data-comparsa): coincide con quello letto dalla scena.
    // Si vede appena arrivano, anche prima che la sezione sia in cima allo schermo
    const conFoto = () => box.dataset.particelle === "on";
    const arrivate = () => box.dataset.arrivate === "1";
    const onParticelle = () => {
      if ((stato === 0 || stato === "sopra") && conFoto()) setNitida(arrivate());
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
      // Tra la foto e il primo servizio resta la parte già scoperta dai punti
      setNitida(daFoto && arrivate());
      dopoMontaggio.current = null;
      if (typeof nuovo !== "number") return;
      setMostrato(nuovo);
      // Dalla foto non si rimonta: il nastro è fermo nella posa che i punti stanno disegnando
      if (daFoto) return;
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

    // Passaggio tra il servizio prima e prima + 1 (s da 0 a 1, all'indietro se si sale): le due animazioni stanno ferme
    // una sopra l'altra, la vecchia si copre dall'alto mentre i suoi punti volano sulla nuova, che si scopre dietro di loro.
    // riposo: il valore di s dal lato del servizio che si vedeva
    let passaggio: { prima: number; s: number; riposo: number; pronto: boolean } | null = null;
    const strato = (servizio: number) => box.querySelector<HTMLElement>(`[data-strato="${servizio}"]`);
    const mostraPassaggio = () => {
      if (!passaggio) return;
      const { prima, s, riposo, pronto } = passaggio;
      // Finché i punti non sono pronti resta intera quella che si vedeva e l'altra è nascosta
      const m = pronto ? s : riposo;
      strato(prima)?.style.setProperty("--via", String(clamp(m / PARTE)));
      // La nuova si scopre dove i punti si sciolgono: lì cade la metà del suo bordo sfumato
      strato(prima + 1)?.style.setProperty("--entra", String(clamp((scoperta(m) + 0.03) / 1.06)));
      if (pronto) particelle.disegnaPassaggio(s);
      setMostrato(m < 0.5 ? prima : prima + 1);
    };
    maschere.current = mostraPassaggio;
    const entraPassaggio = (prima: number) => {
      const vivo = stato;
      const riposo = vivo === prima ? 0 : 1;
      passaggio = { prima, s: riposo, riposo, pronto: false };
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
    // Finito il passaggio resta il servizio d'arrivo, e riparte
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

    // Fermate: il servizio su cui si sosta prende i gesti della pagina. Ogni spostamento guidato ha il suo numero:
    // le chiamate di uno superato non valgono più
    const quanti = competenze.length;
    let fermata: number | null = null;
    let sblocca: (() => void) | null = null;
    let movimento = 0;
    let attesa = 0;
    // Uscendo e rientrando da Progetti il servizio lo decide la fermata d'arrivo, non lo scroll
    let statoGuidato = false;
    // Con i punti della foto c'è una fermata in più, -1: la foto di Chi sono, dove la scena inizia a smontarla.
    // Dopo l'ultimo servizio c'è sempre quella di Progetti, quanti: la fine della traccia
    const conFermataFoto = () => conFoto() && box.dataset.fermataFoto !== undefined;
    const alto = () => (conFermataFoto() ? -1 : 0);
    // Posizione nella pagina di una fermata
    const yDi = (i: number) => {
      if (i < 0) return Number(box.dataset.fermataFoto);
      const r = track.getBoundingClientRect();
      if (i >= quanti) return r.top + window.scrollY + r.height;
      const f = quanti > 1 ? FERMATE.prima + (i * (FERMATE.ultima - FERMATE.prima)) / (quanti - 1) : FERMATE.prima;
      return r.top + window.scrollY + f * (r.height - (stage.clientHeight || 1));
    };
    const libera = () => {
      cancelAnimationFrame(attesa);
      sblocca?.();
      sblocca = null;
    };
    const lasciaFermata = () => {
      fermata = null;
      intercettaGesti(null);
    };
    // Blocca i gesti e porta la pagina a y; arrivati, poi
    const muovi = (y: number, durata: number, easing: (t: number) => number, poi: () => void) => {
      lasciaFermata();
      libera();
      statoGuidato = false;
      sblocca = bloccaScorrimento();
      const numero = ++movimento;
      accompagnaA(y, durata, easing, () => numero === movimento && poi());
    };
    // Sosta sulla fermata i quando le particelle hanno finito e i gesti si sono fermati
    const sosta = (i: number) => {
      const numero = movimento;
      const prova = () => {
        if (numero !== movimento) return;
        if (!particelle.libero() || dallUltimoGesto() < PAUSA) {
          attesa = requestAnimationFrame(prova);
          return;
        }
        libera();
        // Un salto del menu l'ha portata altrove
        if (Math.abs(window.scrollY - yDi(i)) > 2) return;
        fermata = i;
        intercettaGesti(gesto);
      };
      prova();
    };
    // Più è lontana la fermata, più dura l'aggancio
    const aggancia = (i: number) => {
      const y = yDi(i);
      muovi(y, Math.min(1.2, AGGANCIO + Math.abs(window.scrollY - y) / 1500), frenata, () => sosta(i));
    };
    const avviaPassaggio = (da: number, a: number) => {
      muovi(yDi(a), PASSAGGIO, morbida, () => {
        esciPassaggio(a > da);
        sosta(a);
      });
      entraPassaggio(Math.min(da, a));
    };
    const vai = (da: number, a: number, easing = morbida) => {
      if (Math.min(da, a) >= 0 && Math.max(da, a) < quanti) {
        avviaPassaggio(da, a);
        return;
      }
      // Tra la foto e il primo servizio basta portare la pagina: i punti li muove la scena del busto, seguendo lo scroll
      if (Math.min(da, a) < 0) {
        muovi(yDi(a), INGRESSO, easing, () => sosta(a));
        return;
      }
      // Verso Progetti l'ultimo servizio si sbriciola subito, al rientro si ricostruisce subito, mentre la pagina scorre
      muovi(yDi(a), USCITA, easing, () => {
        statoGuidato = false;
        sosta(a);
      });
      statoGuidato = true;
      const nuovo: Stato = a === quanti ? "sotto" : a;
      if (nuovo !== stato) vaiA(nuovo);
    };
    // Prima e dopo le fermate si scorre liberi
    const gesto = (verso: Verso) => {
      if (fermata === null) return false;
      const a = fermata + verso;
      if (a < alto() || a > quanti) {
        lasciaFermata();
        return false;
      }
      vai(fermata, a);
      return true;
    };

    let lettura = 0;
    let yPrima = window.scrollY;
    // L'ultimo scorrimento era un salto del menu
    let salto = false;
    const leggiScroll = () => {
      lettura = 0;
      const y = window.scrollY;
      const daY = yPrima;
      yPrima = y;
      // Nel passaggio s segue lo scorrimento guidato tra le due fermate
      if (passaggio) {
        const a = yDi(passaggio.prima);
        passaggio.s = clamp((y - a) / (yDi(passaggio.prima + 1) - a || 1));
        mostraPassaggio();
        return;
      }
      const r = track.getBoundingClientRect();
      const h = stage.clientHeight || 1;
      const p = clamp(-r.top / (r.height - h || 1));
      const dentro = r.top <= h * 0.2;
      // Con un salto o la barra di scorrimento vale il cambio a tempo
      const nuovo: Stato = !dentro ? "sopra" : p > 0.965 ? "sotto" : Math.min(quanti - 1, Math.floor(p * quanti));
      if (nuovo !== stato && !statoGuidato) vaiA(nuovo);
      if (inSalto()) salto = true;
      if (sblocca || inSalto()) return;
      // Lasciata la fermata senza un gesto (barra di scorrimento): si scorre liberi
      if (fermata !== null && Math.abs(y - yDi(fermata)) > 2) lasciaFermata();
      if (fermata !== null) return;
      // Scendendo si supera la foto, o salendo l'inizio di Progetti: parte da solo il tratto fino al servizio vicino
      const primo = alto();
      if (primo < 0 && daY < yDi(primo) + 1 && y >= yDi(primo) + 1) vai(primo, 0, avvio);
      else if (daY > yDi(quanti) - 1 && y <= yDi(quanti) - 1) vai(quanti, quanti - 1, avvio);
      // Senza i punti della foto, scendendo ci si ferma sul primo servizio
      else if (primo === 0 && daY < yDi(0) && y >= yDi(0)) aggancia(0);
    };
    const onScroll = () => {
      if (!lettura) lettura = requestAnimationFrame(leggiScroll);
    };
    // Atterrati tra due fermate (menu, barra di scorrimento): si va alla più vicina
    const onFineScroll = () => {
      if (sblocca || passaggio || fermata !== null || inSalto()) return;
      const dalMenu = salto;
      salto = false;
      const y = window.scrollY;
      const primo = alto();
      // "Cosa faccio" del menu porta poco sopra il primo servizio: dopo un salto vale anche quel tratto
      const inizio = dalMenu ? Math.min(yDi(primo), yDi(0) - stage.clientHeight) : yDi(primo);
      if (y < inizio - 2 || y > yDi(quanti) + 2) return;
      let vicina = primo;
      for (let i = primo + 1; i <= quanti; i++) if (Math.abs(y - yDi(i)) < Math.abs(y - yDi(vicina))) vicina = i;
      aggancia(vicina);
    };
    const resizeObserver = new ResizeObserver(() => {
      particelle.resize();
      // A riposo si resta sulla fermata, che si è spostata
      if (fermata !== null) accompagnaA(yDi(fermata), 0, frenata);
      onScroll();
    });
    resizeObserver.observe(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onFineScroll);
    leggiScroll();

    return () => {
      cancelAnimationFrame(lettura);
      movimento++;
      libera();
      lasciaFermata();
      maschere.current = null;
      dopoMontaggio.current = null;
      box.removeEventListener("particelle", onParticelle);
      box.removeEventListener("particelle-campiona", onCampiona);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onFineScroll);
      resizeObserver.disconnect();
      particelle.dispose();
    };
  }, [competenze.length]);

  return (
    <>
      <div ref={trackRef} data-traccia-cosa className="h-[360svh] motion-reduce:hidden">
        {/* Desktop: testo a sinistra e animazione a destra; telefono: in colonna, dall'alto sotto la barra, animazione a tutta larghezza */}
        <div
          ref={stageRef}
          className="sticky top-0 h-svh overflow-hidden max-[760px]:flex max-[760px]:flex-col max-[760px]:justify-start max-[760px]:gap-8 max-[760px]:px-[6%] max-[760px]:pt-24"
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

          <div className="absolute top-1/2 right-[7vw] w-[min(52vw,calc(76svh*1.4))] -translate-y-1/2 max-[760px]:static max-[760px]:-mx-[6vw] max-[760px]:w-auto max-[760px]:translate-y-0">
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
