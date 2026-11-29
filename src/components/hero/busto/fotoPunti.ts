import { campionaDom } from "@/components/skills/cosaFaccio/campionaDom";

// Larghezza a cui si legge la foto e fasce orizzontali usate per abbinare i punti
const LATO = 260;
const RIGHE = 140;

// Indici ordinati per fasce (riga) e, dentro ogni fascia, da sinistra a destra (colonna).
// Valore e indice stanno in un solo numero: l'ordinamento numerico nativo è molto più veloce di uno con confronto
const BIT = 2 ** 20;
const SCALA = 1e5;
const chiave = (v: number, i: number) => Math.floor(v * SCALA) * BIT + i;
const indice = (k: number) => ((k % BIT) + BIT) % BIT;
const ordina = (n: number, riga: (i: number) => number, colonna: (i: number) => number) => {
  const chiavi = new Float64Array(n);
  for (let i = 0; i < n; i++) chiavi[i] = chiave(riga(i), i);
  chiavi.sort();
  const idx = Uint32Array.from(chiavi, indice);
  const passo = Math.ceil(n / RIGHE);
  const fascia = new Float64Array(passo);
  for (let s = 0; s < n; s += passo) {
    const quanti = Math.min(n, s + passo) - s;
    const f = fascia.subarray(0, quanti);
    for (let j = 0; j < quanti; j++) f[j] = chiave(colonna(idx[s + j]), idx[s + j]);
    f.sort();
    for (let j = 0; j < quanti; j++) idx[s + j] = indice(f[j]);
  }
  return idx;
};
// L'ordine dei punti della foto non cambia: si calcola una volta sola
const ordineFoto = new WeakMap<Float32Array, Uint32Array>();

/**
 * Distribuisce gli n punti del busto sulla foto: per ognuno un posto (u, v da 0 a 1, v verso il basso)
 * e il colore del pixel. Più un pixel è pieno, più punti riceve; i pixel trasparenti nessuno
 */
export async function puntiDallaFoto(src: string, posizioni: Float32Array, n: number) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = LATO;
  const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
  const tela = document.createElement("canvas");
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;

  const pesi = new Float32Array(w * h);
  let somma = 0;
  for (let i = 0; i < w * h; i++) {
    somma += px[i * 4 + 3] / 255;
    pesi[i] = somma;
  }
  if (!somma) return null;

  const su = new Float32Array(n);
  const sv = new Float32Array(n);
  const col = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const r = Math.random() * somma;
    let lo = 0;
    let hi = w * h - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pesi[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    su[k] = ((lo % w) + Math.random()) / w;
    sv[k] = (Math.floor(lo / w) + Math.random()) / h;
    for (let c = 0; c < 3; c++) col[k * 3 + c] = px[lo * 4 + c] / 255;
  }

  // Chi si stacca per primo arriva per primo: il fondo del busto (si stacca per primo) va sulla testa della foto
  const busto = ordina(n, (i) => posizioni[i * 3 + 1], (i) => posizioni[i * 3]);
  const foto = ordina(n, (i) => sv[i], (i) => su[i]);

  const posto = new Float32Array(n * 2);
  const colore = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) {
    const b = busto[j];
    const f = foto[j];
    posto[b * 2] = su[f];
    posto[b * 2 + 1] = sv[f];
    colore.set(col.subarray(f * 3, f * 3 + 3), b * 3);
  }
  return { posto, colore };
}

/**
 * Distribuisce gli n punti già sulla foto (`posto`) su ciò che si vede in `box`: per ognuno un posto (u, v da 0 a 1)
 * e il colore. Come per la foto, il fondo della foto (si stacca per primo) va in cima all'animazione
 */
export function puntiDaAnimazione(box: HTMLElement, posto: Float32Array, n: number) {
  const r = box.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const campione = campionaDom(box, r, n, true);
  if (campione.x.length < n) return null;
  let foto = ordineFoto.get(posto);
  if (!foto) {
    foto = ordina(n, (i) => -posto[i * 2 + 1], (i) => posto[i * 2]);
    ordineFoto.set(posto, foto);
  }
  const meta = ordina(n, (i) => campione.y[i], (i) => campione.x[i]);
  const arrivo = new Float32Array(n * 2);
  const colore = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) {
    const p = foto[j];
    const m = meta[j];
    arrivo[p * 2] = campione.x[m] / r.width;
    arrivo[p * 2 + 1] = campione.y[m] / r.height;
    const [cr, cg, cb] = campione.colore[m].match(/\d+/g)?.map(Number) ?? [255, 255, 255];
    colore.set([cr / 255, cg / 255, cb / 255], p * 3);
  }
  return { arrivo, colore };
}
