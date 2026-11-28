// Avvisa il resto della pagina (la navbar) che il busto ha finito di comporsi
const EVENTO = "busto:pronto";

export function segnalaBustoPronto() {
  document.documentElement.dataset.busto = "pronto";
  window.dispatchEvent(new Event(EVENTO));
}

export function quandoBustoPronto(callback: () => void) {
  if (document.documentElement.dataset.busto === "pronto") {
    const id = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(id);
  }
  window.addEventListener(EVENTO, callback, { once: true });
  return () => window.removeEventListener(EVENTO, callback);
}
