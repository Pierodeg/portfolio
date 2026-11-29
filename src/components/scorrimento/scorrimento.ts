import Lenis from "lenis";

// Scorrimento "accompagnato" su tutto il sito, come in Ruchia e Lulè Art: Lenis smussa rotella e touchpad,
// il dito su telefono resta nativo. La pagina scorre davvero, quindi sticky, observer e scene allo scroll non cambiano
let lenis: Lenis | null = null;

/** Avvia lo scorrimento morbido (non con le animazioni ridotte); restituisce la pulizia */
export function avviaScorrimento() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const istanza = new Lenis({
    duration: 3,
    autoRaf: true,
    anchors: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });
  lenis = istanza;
  return () => {
    istanza.destroy();
    if (lenis === istanza) lenis = null;
  };
}

/** Scorre a un punto (px, selettore o elemento) con la stessa morbidezza della rotella */
export function scorriA(destinazione: number | string | HTMLElement) {
  if (lenis) {
    lenis.scrollTo(destinazione);
    return;
  }
  if (typeof destinazione === "number") {
    window.scrollTo({ top: destinazione, behavior: "smooth" });
    return;
  }
  const el = typeof destinazione === "string" ? document.querySelector(destinazione) : destinazione;
  el?.scrollIntoView({ behavior: "smooth" });
}
