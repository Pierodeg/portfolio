import Lenis from "lenis";

// Scorrimento "accompagnato" su tutto il sito, come in Ruchia e Lulè Art: Lenis smussa rotella e touchpad,
// il dito su telefono resta nativo. La pagina scorre davvero, quindi sticky, observer e scene allo scroll non cambiano
let lenis: Lenis | null = null;

/** Verso di un gesto: 1 verso il basso, -1 verso l'alto */
export type Verso = 1 | -1;

// Blocco: i gesti non muovono la pagina e non arrivano a Lenis. Niente overflow nascosto, che farebbe sparire la barra
let blocchi = 0;
let intercettore: ((verso: Verso) => boolean) | null = null;
let ultimoGesto = -Infinity;
let toccoY = 0;
const TASTI: Record<string, Verso> = { ArrowDown: 1, PageDown: 1, End: 1, " ": 1, ArrowUp: -1, PageUp: -1, Home: -1 };

const gesto = (e: Event, delta: number) => {
  if (!delta) return;
  ultimoGesto = performance.now();
  if (!blocchi && !intercettore?.(delta > 0 ? 1 : -1)) return;
  if (e.cancelable) e.preventDefault();
  e.stopPropagation();
};
const onWheel = (e: WheelEvent) => {
  if (!e.ctrlKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) gesto(e, e.deltaY);
};
const onTouchStart = (e: TouchEvent) => {
  toccoY = e.touches[0]?.clientY ?? 0;
};
const onTouchMove = (e: TouchEvent) => {
  const y = e.touches[0]?.clientY;
  if (y === undefined || e.touches.length > 1) return;
  gesto(e, toccoY - y);
  toccoY = y;
};
const onKey = (e: KeyboardEvent) => {
  const el = e.target instanceof HTMLElement ? e.target : null;
  if (e.altKey || e.ctrlKey || e.metaKey || el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? "")) return;
  // Lo spazio su un bottone o un link lo attiva
  if (e.key === " " && el?.closest("button, a, summary, [role=button]")) return;
  const verso = TASTI[e.key];
  if (verso) gesto(e, e.key === " " && e.shiftKey ? -1 : verso);
};
const opzioni = { capture: true, passive: false };

/** Avvia lo scorrimento morbido (non con le animazioni ridotte); restituisce la pulizia */
export function avviaScorrimento() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const istanza = new Lenis({
    duration: 3,
    autoRaf: true,
    // I salti del menu si riconoscono: chi guida lo scroll non li ferma
    anchors: { userData: { salto: true } },
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });
  lenis = istanza;
  // Sul documento in cattura: arrivano prima di Lenis, che ascolta la finestra
  document.addEventListener("wheel", onWheel, opzioni);
  document.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
  document.addEventListener("touchmove", onTouchMove, opzioni);
  document.addEventListener("keydown", onKey, opzioni);
  return () => {
    document.removeEventListener("wheel", onWheel, opzioni);
    document.removeEventListener("touchstart", onTouchStart, { capture: true });
    document.removeEventListener("touchmove", onTouchMove, opzioni);
    document.removeEventListener("keydown", onKey, opzioni);
    istanza.destroy();
    if (lenis === istanza) lenis = null;
  };
}

/** Scorre a un punto (px, selettore o elemento) con la stessa morbidezza della rotella */
export function scorriA(destinazione: number | string | HTMLElement) {
  if (lenis) {
    lenis.scrollTo(destinazione, { userData: { salto: true } });
    return;
  }
  if (typeof destinazione === "number") {
    window.scrollTo({ top: destinazione, behavior: "smooth" });
    return;
  }
  const el = typeof destinazione === "string" ? document.querySelector(destinazione) : destinazione;
  el?.scrollIntoView({ behavior: "smooth" });
}

/** Vero mentre la pagina va verso un'ancora del menu o un punto chiesto con scorriA */
export const inSalto = () => lenis?.userData.salto === true;

/** Blocca rotella, dito e tasti finché non si chiama la funzione restituita */
export function bloccaScorrimento() {
  blocchi++;
  let attivo = true;
  return () => {
    if (attivo) blocchi--;
    attivo = false;
  };
}

/** Mentre è impostato riceve ogni gesto verticale: se restituisce true il gesto non muove la pagina */
export function intercettaGesti(fn: ((verso: Verso) => boolean) | null) {
  intercettore = fn;
}

/** Millisecondi dall'ultimo gesto: per aspettare che finisca, inerzia del touchpad compresa */
export const dallUltimoGesto = () => performance.now() - ultimoGesto;

/** Porta la pagina a `y` in `durata` secondi anche a scorrimento bloccato; con durata 0 ci salta */
export function accompagnaA(y: number, durata: number, easing: (t: number) => number, onFine?: () => void) {
  let fatto = false;
  const fine = () => {
    if (fatto) return;
    fatto = true;
    window.clearTimeout(riserva);
    onFine?.();
  };
  // Se l'animazione venisse interrotta, il blocco non deve restare per sempre
  const riserva = window.setTimeout(fine, durata * 1000 + 600);
  if (!lenis) {
    window.scrollTo({ top: y, behavior: "instant" });
    requestAnimationFrame(fine);
    return;
  }
  lenis.scrollTo(y, { duration: durata, easing, immediate: durata === 0, lock: true, force: true, onComplete: fine });
}
