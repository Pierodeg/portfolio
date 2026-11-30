import { ordinaPerRighe } from "./campionaDom";

/** Punti con il loro colore, in pixel del canvas; ordine da 0 (struttura esterna) a 1 (dettagli) */
export type Campione = { x: Float32Array; y: Float32Array; colore: string[]; ordine: Float32Array };
/** Da dove arrivano i punti della costruzione: vicino al loro posto, dall'alto o dal basso */
type Origine = "vicino" | "alto" | "basso";

// Tempi in secondi: ritardo massimo dell'onda e durata di ogni punto
const SBRICIOLA = { onda: 0.8, vita: 0.9 };
const COSTRUISCI = { onda: 1.2, volo: 0.7 };
// Quando la costruzione è a questo punto riappare l'animazione nitida; poi le particelle restano ancora un po' e svaniscono
const NITIDA = 0.8;
const SVANISCE = { da: -0.2, durata: 0.7 };
const LATO = 1.8;
// Passaggio tra due servizi, con s da 0 a 1 lungo lo scroll: la riga y (0 in cima, 1 in fondo) della vecchia
// parte a s = PARTE·y, i punti atterrano sulla riga y della nuova a s = ATTERRA + 0.5·y e poi si sciolgono,
// tutti entro s = 1. Le maschere di CosaFaccio coprono la vecchia e scoprono la nuova con gli stessi tempi
export const PARTE = 0.5;
const ATTERRA = 0.39;
const SCIOLGONO = 0.08;
/** Riga della nuova (0 in cima, 1 in fondo) su cui i punti si stanno sciogliendo al punto s: fin lì la si scopre */
export const scoperta = (s: number) => (s - ATTERRA - SCIOLGONO / 2) / 0.5;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Particelle su un canvas 2D in due gruppi: uno che si sbriciola e uno che costruisce. Disegnano solo quando servono */
export function creaParticelle(canvas: HTMLCanvasElement, n: number) {
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  const palette: string[] = [];
  const indice = (c: string) => {
    const i = palette.indexOf(c);
    return i >= 0 ? i : palette.push(c) - 1;
  };
  // Ordina i punti per colore: si cambia fillStyle solo quando cambia il colore
  const perColore = (col: Uint16Array, quanti: number) => Uint32Array.from({ length: quanti }, (_, i) => i).sort((a, b) => col[a] - col[b]);

  const f = () => new Float32Array(n);
  // s: punti che si sbriciolano (posizione di partenza e velocità); c: punti che costruiscono (arrivo, scarto iniziale, posizione attuale)
  const s = { attivo: false, inizio: 0, quanti: 0, x: f(), y: f(), vx: f(), vy: f(), rit: f(), col: new Uint16Array(n), giro: new Uint32Array(0) };
  const c = {
    attivo: false,
    inizio: 0,
    quanti: 0,
    tx: f(),
    ty: f(),
    ox: f(),
    oy: f(),
    cx: f(),
    cy: f(),
    rit: f(),
    col: new Uint16Array(n),
    giro: new Uint32Array(0),
    nitida: undefined as (() => void) | undefined,
  };
  const durataC = COSTRUISCI.onda + 0.25 + COSTRUISCI.volo;
  // p: punti del passaggio, da (ax, ay) sulla vecchia a (bx, by) sulla nuova; parte e atterra in valori di s
  const p = {
    attivo: false,
    quanti: 0,
    ax: f(),
    ay: f(),
    bx: f(),
    by: f(),
    parte: f(),
    atterra: f(),
    arco: f(),
    colA: new Uint16Array(n),
    colB: new Uint16Array(n),
    giroA: new Uint32Array(0),
    giroB: new Uint32Array(0),
  };
  let frame = 0;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const disegna = (ora: number) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    let colore = -1;
    if (s.attivo) {
      const t = (ora - s.inizio) / 1000;
      for (const i of s.giro) {
        const v = (t - s.rit[i]) / SBRICIOLA.vita;
        if (v < 0) {
          ctx.globalAlpha = 1;
        } else if (v < 1) {
          ctx.globalAlpha = 1 - v;
        } else continue;
        const tau = Math.max(0, v) * SBRICIOLA.vita;
        if (s.col[i] !== colore) ctx.fillStyle = palette[(colore = s.col[i])];
        ctx.fillRect(s.x[i] + s.vx[i] * tau, s.y[i] + s.vy[i] * tau + 260 * tau * tau, LATO, LATO);
      }
      if (t > SBRICIOLA.onda + 0.3 + SBRICIOLA.vita) s.attivo = false;
    }
    if (c.attivo) {
      const t = (ora - c.inizio) / 1000;
      const sfuma = 1 - clamp((t - durataC - SVANISCE.da) / SVANISCE.durata);
      colore = -1;
      for (const i of c.giro) {
        const v = clamp((t - c.rit[i]) / COSTRUISCI.volo);
        const e = easeOut(v);
        c.cx[i] = c.tx[i] + c.ox[i] * (1 - e);
        c.cy[i] = c.ty[i] + c.oy[i] * (1 - e);
        if (v <= 0) continue;
        ctx.globalAlpha = Math.min(1, v * 1.6) * sfuma;
        if (c.col[i] !== colore) ctx.fillStyle = palette[(colore = c.col[i])];
        ctx.fillRect(c.cx[i], c.cy[i], LATO, LATO);
      }
      if (t / durataC >= NITIDA && c.nitida) {
        c.nitida();
        c.nitida = undefined;
      }
      if (t >= durataC + SVANISCE.da + SVANISCE.durata) c.attivo = false;
    }
    ctx.globalAlpha = 1;
    frame = s.attivo || c.attivo ? requestAnimationFrame(disegna) : 0;
    if (!frame) ctx.clearRect(0, 0, w, h);
  };
  const avvia = () => {
    if (!frame) frame = requestAnimationFrame(disegna);
  };

  resize();

  return {
    /** Sbriciola un campione, o la costruzione in corso se `da` è null; i frammenti cadono (o salgono) e svaniscono */
    sbriciola(da: Campione | null, verso: "giu" | "su") {
      let x0 = Infinity;
      let x1 = -Infinity;
      if (da === null) {
        if (!c.attivo) return;
        // Costruzione non ancora partita: non c'è niente da sbriciolare
        if (performance.now() < c.inizio) {
          c.attivo = false;
          return;
        }
        s.quanti = c.quanti;
        s.x.set(c.cx.subarray(0, c.quanti));
        s.y.set(c.cy.subarray(0, c.quanti));
        s.col.set(c.col.subarray(0, c.quanti));
        c.attivo = false;
      } else {
        if (!da.x.length) return;
        s.quanti = Math.min(n, da.x.length);
        for (let i = 0; i < s.quanti; i++) {
          s.x[i] = da.x[i];
          s.y[i] = da.y[i];
          s.col[i] = indice(da.colore[i]);
        }
      }
      for (let i = 0; i < s.quanti; i++) {
        x0 = Math.min(x0, s.x[i]);
        x1 = Math.max(x1, s.x[i]);
      }
      for (let i = 0; i < s.quanti; i++) {
        // L'onda passa da sinistra a destra
        s.rit[i] = ((s.x[i] - x0) / (x1 - x0 || 1)) * SBRICIOLA.onda + Math.random() * 0.3;
        s.vx[i] = (Math.random() - 0.5) * 40;
        s.vy[i] = verso === "giu" ? 10 + Math.random() * 60 : -(60 + Math.random() * 120);
      }
      s.giro = perColore(s.col, s.quanti);
      s.inizio = performance.now();
      s.attivo = true;
      avvia();
    },
    /**
     * Costruisce un campione partendo dalla struttura esterna, dopo `attesa` secondi (il tempo di veder sbriciolare la precedente);
     * `nitida` scatta quando deve riapparire l'animazione
     */
    costruisci(a: Campione, da: Origine, nitida?: () => void, attesa = 0) {
      c.quanti = Math.min(n, a.x.length);
      for (let i = 0; i < c.quanti; i++) {
        c.tx[i] = a.x[i];
        c.ty[i] = a.y[i];
        c.col[i] = indice(a.colore[i]);
        c.rit[i] = a.ordine[i] * COSTRUISCI.onda + Math.random() * 0.25;
        const ang = Math.random() * Math.PI * 2;
        const dist = da === "vicino" ? 10 + Math.random() * 30 : 40 + Math.random() * 160;
        c.ox[i] = da === "vicino" ? Math.cos(ang) * dist : (Math.random() - 0.5) * 30;
        c.oy[i] = da === "vicino" ? Math.sin(ang) * dist : da === "alto" ? -dist : dist;
      }
      c.giro = perColore(c.col, c.quanti);
      c.nitida = c.quanti ? nitida : undefined;
      c.inizio = performance.now() + attesa * 1000;
      c.attivo = c.quanti > 0;
      if (!c.quanti) nitida?.();
      avvia();
    },
    costruendo: () => c.attivo,
    /** Nessuna sbriciolata o costruzione in corso: il canvas è libero per un passaggio */
    libero: () => !s.attivo && !c.attivo,
    /**
     * Prepara il passaggio da `a` a `b`: i punti si abbinano per righe (la cima della vecchia va sulla cima della nuova).
     * `alto` e `altezza` sono il riquadro delle animazioni in px del canvas
     */
    passaggio(a: Campione, b: Campione, alto: number, altezza: number) {
      const quanti = Math.min(n, a.x.length, b.x.length);
      const ia = ordinaPerRighe(quanti, (i) => a.y[i], (i) => a.x[i]);
      const ib = ordinaPerRighe(quanti, (i) => b.y[i], (i) => b.x[i]);
      for (let j = 0; j < quanti; j++) {
        const i = ia[j];
        const k = ib[j];
        p.ax[j] = a.x[i];
        p.ay[j] = a.y[i];
        p.bx[j] = b.x[k];
        p.by[j] = b.y[k];
        p.colA[j] = indice(a.colore[i]);
        p.colB[j] = indice(b.colore[k]);
        p.parte[j] = PARTE * clamp((a.y[i] - alto) / altezza);
        p.atterra[j] = Math.max(p.parte[j] + 0.15, ATTERRA + 0.5 * clamp((b.y[k] - alto) / altezza) + Math.random() * 0.03);
        p.arco[j] = (Math.random() - 0.5) * 70;
      }
      p.quanti = quanti;
      p.giroA = perColore(p.colA, quanti);
      p.giroB = perColore(p.colB, quanti);
      p.attivo = quanti > 0;
    },
    /** Disegna il passaggio al punto s: prima metà del volo con il colore della vecchia, seconda con quello della nuova */
    disegnaPassaggio(sp: number) {
      if (!ctx || !p.attivo) return;
      ctx.clearRect(0, 0, w, h);
      for (const nuova of [false, true]) {
        const col = nuova ? p.colB : p.colA;
        let colore = -1;
        for (const i of nuova ? p.giroB : p.giroA) {
          if (sp < p.parte[i]) continue;
          const k = clamp((sp - p.parte[i]) / (p.atterra[i] - p.parte[i]));
          if (k >= 0.5 !== nuova) continue;
          const alfa = Math.min(1, k * 10) * (1 - clamp((sp - p.atterra[i]) / SCIOLGONO));
          if (alfa <= 0) continue;
          const e = k * k * (3 - 2 * k);
          const curva = Math.sin(Math.PI * k) * p.arco[i];
          ctx.globalAlpha = alfa;
          if (col[i] !== colore) ctx.fillStyle = palette[(colore = col[i])];
          ctx.fillRect(p.ax[i] + (p.bx[i] - p.ax[i]) * e + curva, p.ay[i] + (p.by[i] - p.ay[i]) * e + curva * 0.4, LATO, LATO);
        }
      }
      ctx.globalAlpha = 1;
    },
    chiudiPassaggio() {
      p.attivo = false;
      if (!frame) ctx?.clearRect(0, 0, w, h);
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
