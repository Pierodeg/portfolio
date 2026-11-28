import type { Campione } from "./particelle";

type Primitiva = { x: number; y: number; w: number; h: number; bordo: boolean; colore: string; peso: number; profondita: number };

// Qualsiasi colore CSS (anche oklab, color-mix...) letto da un pixel: null se quasi trasparente.
// Sul fondo scuro i quasi neri sparirebbero: diventano viola tenue
const SUPERFICIE = "rgb(74,66,130)";
let pixel: CanvasRenderingContext2D | null = null;
const colori = new Map<string, string | null>();
function rgb(css: string) {
  const noto = colori.get(css);
  if (noto !== undefined) return noto;
  if (!pixel) {
    const tela = document.createElement("canvas");
    tela.width = tela.height = 1;
    pixel = tela.getContext("2d", { willReadFrequently: true });
  }
  if (!pixel) return null;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "#000";
  pixel.fillStyle = css;
  pixel.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
  const luce = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const valore = a < 40 ? null : luce < 0.1 ? SUPERFICIE : `rgb(${r},${g},${b})`;
  colori.set(css, valore);
  return valore;
}

/**
 * Trasforma in n punti colorati ciò che si vede dentro `radice` (sfondi, bordi, testi, icone),
 * in coordinate relative a `rif`. Con `tuttoVisibile` conta anche i pezzi ancora trasparenti
 */
export function campionaDom(radice: HTMLElement, rif: DOMRect, n: number, tuttoVisibile: boolean): Campione {
  const box = radice.getBoundingClientRect();
  const primitive: Primitiva[] = [];
  const opacita = new Map<Element, number>();
  const visibilita = (el: Element): number => {
    if (tuttoVisibile || el === radice) return 1;
    const nota = opacita.get(el);
    if (nota !== undefined) return nota;
    const o = parseFloat(getComputedStyle(el).opacity) * (el.parentElement ? visibilita(el.parentElement) : 1);
    opacita.set(el, o);
    return o;
  };
  // Quanto è annidato un elemento: i contenitori esterni sono la struttura, quelli interni i dettagli
  const livello = (el: Element) => {
    let d = 0;
    for (let e: Element | null = el; e && e !== radice; e = e.parentElement) d++;
    return d;
  };
  let profondita = 0;
  const aggiungi = (r: DOMRect, bordo: boolean, colore: string, peso: number) => {
    const x0 = Math.max(r.left, box.left);
    const y0 = Math.max(r.top, box.top);
    const x1 = Math.min(r.right, box.right);
    const y1 = Math.min(r.bottom, box.bottom);
    if (x1 - x0 < 1 || y1 - y0 < 1) return;
    primitive.push({ x: x0 - rif.left, y: y0 - rif.top, w: x1 - x0, h: y1 - y0, bordo, colore, peso, profondita });
  };
  // Le superfici grandi non devono prendersi tutti i punti
  const area = (r: DOMRect) => (r.width * r.height) ** 0.8;

  for (const el of radice.querySelectorAll("*")) {
    if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || visibilita(el) < 0.2) continue;
    profondita = livello(el);
    if (el instanceof SVGSVGElement) {
      const c = rgb(cs.color);
      if (c) aggiungi(r, false, c, area(r));
      continue;
    }
    const sfondo = rgb(cs.backgroundColor);
    if (sfondo) aggiungi(r, false, sfondo, area(r));
    if (parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0) {
      const c = rgb(cs.borderTopWidth !== "0px" ? cs.borderTopColor : cs.borderLeftColor);
      if (c) aggiungi(r, true, c, (r.width + r.height) * 5);
    }
    for (const nodo of el.childNodes) {
      if (nodo.nodeType !== Node.TEXT_NODE || !nodo.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(nodo);
      const tr = range.getBoundingClientRect();
      const c = rgb(cs.color);
      profondita = livello(el) + 1;
      if (c) aggiungi(tr, false, c, area(tr) * 1.4);
    }
  }

  const x = new Float32Array(primitive.length ? n : 0);
  const y = new Float32Array(x.length);
  const ordine = new Float32Array(x.length);
  const colore: string[] = [];
  if (!primitive.length) return { x, y, colore, ordine };
  // Ordine da 0 (il contenitore più esterno) a 1 (il dettaglio più interno)
  const minimo = Math.min(...primitive.map((p) => p.profondita));
  const intervallo = Math.max(1, Math.max(...primitive.map((p) => p.profondita)) - minimo);
  const pesi: number[] = [];
  primitive.reduce((s, p) => {
    pesi.push(s + p.peso);
    return s + p.peso;
  }, 0);
  const totale = pesi[pesi.length - 1];
  for (let i = 0; i < n; i++) {
    const r = Math.random() * totale;
    let lo = 0;
    let hi = pesi.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pesi[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const p = primitive[lo];
    if (p.bordo) {
      // Un punto a caso sul perimetro
      let d = Math.random() * 2 * (p.w + p.h);
      if (d < p.w) [x[i], y[i]] = [p.x + d, p.y];
      else if ((d -= p.w) < p.h) [x[i], y[i]] = [p.x + p.w, p.y + d];
      else if ((d -= p.h) < p.w) [x[i], y[i]] = [p.x + p.w - d, p.y + p.h];
      else [x[i], y[i]] = [p.x, p.y + p.h - (d - p.w)];
    } else [x[i], y[i]] = [p.x + Math.random() * p.w, p.y + Math.random() * p.h];
    colore.push(p.colore);
    ordine[i] = (p.profondita - minimo) / intervallo;
  }
  return { x, y, colore, ordine };
}
