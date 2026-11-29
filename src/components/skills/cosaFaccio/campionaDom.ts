import type { Campione } from "./particelle";

type Rett = { left: number; top: number; right: number; bottom: number };
type Tipo = "pieno" | "bordo";
/** Dissolvenza da sinistra (mask-image): da `da` a `a` i punti passano da nessuno a tutti, in px del canvas */
type Sfuma = { da: number; a: number } | null;
type Primitiva = { x: number; y: number; w: number; h: number; tipo: Tipo; colori: string[]; peso: number; profondita: number; sfuma: Sfuma };
type Colore = { css: string; scuro: boolean };

// Qualsiasi colore CSS (anche oklab, color-mix...) letto da un pixel: null se quasi trasparente.
// Sul fondo scuro i quasi neri sparirebbero: diventano viola tenue e contano come "scuri"
const SUPERFICIE = "rgb(74,66,130)";
const COLORE = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)|#[\da-f]{3,8}\b/gi;
let pixel: CanvasRenderingContext2D | null = null;
const colori = new Map<string, Colore | null>();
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
  const valore = a < 40 ? null : luce < 0.1 ? { css: SUPERFICIE, scuro: true } : { css: `rgb(${r},${g},${b})`, scuro: false };
  colori.set(css, valore);
  return valore;
}

// Colore pieno o, se lo sfondo è una sfumatura, i colori delle sue tappe
function coloriSfondo(cs: CSSStyleDeclaration) {
  const pieno = rgb(cs.backgroundColor);
  if (pieno) return [pieno];
  if (!cs.backgroundImage.includes("gradient")) return [];
  return (cs.backgroundImage.match(COLORE) ?? []).map(rgb).filter((c): c is Colore => c !== null);
}

// Indici ordinati per fasce (riga) e, dentro ogni fascia, da sinistra a destra (colonna): così si abbinano due insiemi di punti.
// Valore e indice stanno in un solo numero: l'ordinamento numerico nativo è molto più veloce di uno con confronto
const BIT = 2 ** 20;
const SCALA = 1e5;
const chiave = (v: number, i: number) => Math.floor(v * SCALA) * BIT + i;
const indice = (k: number) => ((k % BIT) + BIT) % BIT;
export function ordinaPerRighe(n: number, riga: (i: number) => number, colonna: (i: number) => number, righe = 140) {
  const chiavi = new Float64Array(n);
  for (let i = 0; i < n; i++) chiavi[i] = chiave(riga(i), i);
  chiavi.sort();
  const idx = Uint32Array.from(chiavi, indice);
  const passo = Math.ceil(n / righe);
  const fascia = new Float64Array(passo);
  for (let s = 0; s < n; s += passo) {
    const quanti = Math.min(n, s + passo) - s;
    const f = fascia.subarray(0, quanti);
    for (let j = 0; j < quanti; j++) f[j] = chiave(colonna(idx[s + j]), idx[s + j]);
    f.sort();
    for (let j = 0; j < quanti; j++) idx[s + j] = indice(f[j]);
  }
  return idx;
}

const interseca = (a: Rett, b: Rett): Rett => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
});

// clip-path: inset(...) come rettangolo nello schermo; le altre forme non tagliano
function taglioInset(el: Element) {
  const cp = getComputedStyle(el).clipPath;
  if (!cp.startsWith("inset(")) return null;
  const r = el.getBoundingClientRect();
  const v = cp.slice(6, -1).split(" round ")[0].trim().split(/\s+/);
  const [t, d = t, b = t, s = d] = v;
  const px = (tok: string, lato: number) => (tok.endsWith("%") ? (parseFloat(tok) / 100) * lato : parseFloat(tok) || 0);
  return { left: r.left + px(s, r.width), top: r.top + px(t, r.height), right: r.right - px(d, r.width), bottom: r.bottom - px(b, r.height) };
}

// mask-image: linear-gradient(90deg, trasparente 0, pieno N%) come tratto in px dello schermo
function sfumaSinistra(el: Element) {
  const m = getComputedStyle(el).maskImage.match(/^linear-gradient\(90deg, rgba\(0, 0, 0, 0\) 0px, .+ ([\d.]+)%\)$/);
  if (!m) return null;
  const r = el.getBoundingClientRect();
  return { da: r.left, a: r.left + (parseFloat(m[1]) / 100) * r.width };
}

/**
 * Trasforma in n punti colorati ciò che si vede dentro `radice` (sfondi, bordi, testi, icone), in coordinate relative a `rif`:
 * solo le parti non tagliate (overflow, clip-path inset), i testi come righe sottili, i fondi scuri soprattutto come contorno.
 * Con `ingressi` le dissolvenze d'ingresso (data-ingresso) contano come già visibili: il resto segue la sua opacità
 */
export function campionaDom(radice: HTMLElement, rif: DOMRect, n: number, ingressi: boolean): Campione {
  const box = radice.getBoundingClientRect();
  const primitive: Primitiva[] = [];
  const opacita = new Map<Element, number>();
  const visibilita = (el: Element): number => {
    if (el === radice) return 1;
    const nota = opacita.get(el);
    if (nota !== undefined) return nota;
    const propria = ingressi && el instanceof HTMLElement && el.dataset.ingresso !== undefined ? 1 : parseFloat(getComputedStyle(el).opacity);
    const o = propria * (el.parentElement ? visibilita(el.parentElement) : 1);
    opacita.set(el, o);
    return o;
  };
  // Dove un elemento può disegnare: il box, tagliato dagli antenati con overflow nascosto e dai clip-path
  const ritagli = new Map<Element, Rett>();
  const ritaglio = (el: Element): Rett => {
    if (el === radice) return box;
    const noto = ritagli.get(el);
    if (noto) return noto;
    const padre = el.parentElement;
    let r = padre ? ritaglio(padre) : box;
    if (padre && padre !== radice && /hidden|clip/.test(getComputedStyle(padre).overflow)) r = interseca(r, padre.getBoundingClientRect());
    const inset = taglioInset(el);
    if (inset) r = interseca(r, inset);
    ritagli.set(el, r);
    return r;
  };
  const sfumature = new Map<Element, Sfuma>();
  const sfuma = (el: Element): Sfuma => {
    if (el === radice) return null;
    const nota = sfumature.get(el);
    if (nota !== undefined) return nota;
    const s = sfumaSinistra(el) ?? (el.parentElement ? sfuma(el.parentElement) : null);
    sfumature.set(el, s);
    return s;
  };
  // Quanto è annidato un elemento: i contenitori esterni sono la struttura, quelli interni i dettagli
  const livello = (el: Element) => {
    let d = 0;
    for (let e: Element | null = el; e && e !== radice; e = e.parentElement) d++;
    return d;
  };
  let profondita = 0;
  let dissolvenza: Sfuma = null;
  // Il peso si calcola sulla parte visibile: le superfici grandi non devono prendersi tutti i punti
  const aggiungi = (r: Rett, clip: Rett, tipo: Tipo, c: Colore[], fattore: number) => {
    const v = interseca(r, clip);
    const w = v.right - v.left;
    const h = v.bottom - v.top;
    if (w < 1 || h < 1 || !c.length) return;
    const peso = (tipo === "bordo" ? w + h : (w * h) ** 0.8) * fattore;
    const s = dissolvenza && { da: dissolvenza.da - rif.left, a: dissolvenza.a - rif.left };
    primitive.push({ x: v.left - rif.left, y: v.top - rif.top, w, h, tipo, colori: c.map((k) => k.css), peso, profondita, sfuma: s });
  };

  for (const el of radice.querySelectorAll("*")) {
    if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || visibilita(el) < 0.2) continue;
    const clip = ritaglio(el);
    dissolvenza = sfuma(el);
    profondita = livello(el);
    if (el instanceof SVGSVGElement) {
      const c = rgb(cs.color);
      if (c) aggiungi(r, clip, "pieno", [c], 1);
      continue;
    }
    const sfondo = coloriSfondo(cs);
    // Un fondo scuro sul fondo della pagina si vede appena: soprattutto il contorno
    if (sfondo.length && sfondo.every((c) => c.scuro)) {
      aggiungi(r, clip, "bordo", sfondo, 3);
      aggiungi(r, clip, "pieno", sfondo, 0.1);
    } else if (sfondo.length) aggiungi(r, clip, "pieno", sfondo, 1);
    if (parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0) {
      const c = rgb(cs.borderTopWidth !== "0px" ? cs.borderTopColor : cs.borderLeftColor);
      if (c) aggiungi(r, clip, "bordo", [c], 5);
    }
    const testo = rgb(cs.color);
    if (!testo) continue;
    for (const nodo of el.childNodes) {
      if (nodo.nodeType !== Node.TEXT_NODE || !nodo.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(nodo);
      profondita = livello(el) + 1;
      // Una fascia sottile al centro di ogni riga, dove stanno le lettere
      for (const riga of range.getClientRects()) {
        const fascia = { left: riga.left, right: riga.right, top: riga.top + riga.height * 0.28, bottom: riga.bottom - riga.height * 0.28 };
        aggiungi(fascia, clip, "pieno", [testo], 2.2);
      }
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
  for (let i = 0, tentativi = 0; i < n; tentativi++) {
    const r = Math.random() * totale;
    let lo = 0;
    let hi = pesi.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pesi[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const p = primitive[lo];
    if (p.tipo === "bordo") {
      // Un punto a caso sul perimetro
      let d = Math.random() * 2 * (p.w + p.h);
      if (d < p.w) [x[i], y[i]] = [p.x + d, p.y];
      else if ((d -= p.w) < p.h) [x[i], y[i]] = [p.x + p.w, p.y + d];
      else if ((d -= p.h) < p.w) [x[i], y[i]] = [p.x + p.w - d, p.y + p.h];
      else [x[i], y[i]] = [p.x, p.y + p.h - (d - p.w)];
    } else [x[i], y[i]] = [p.x + Math.random() * p.w, p.y + Math.random() * p.h];
    // Nella dissolvenza i punti si diradano verso sinistra (con un limite ai tentativi, per non girare a vuoto)
    const s = p.sfuma;
    if (s && x[i] < s.a && tentativi < n * 20 && Math.random() * (s.a - s.da) > x[i] - s.da) continue;
    colore.push(p.colori[Math.floor(Math.random() * p.colori.length)]);
    ordine[i] = (p.profondita - minimo) / intervallo;
    i++;
  }
  return { x, y, colore, ordine };
}
