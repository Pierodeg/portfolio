// Poster disegnati su canvas per ogni strumento dello stack: uno stile grafico diverso a rotazione
export type Strumento = { nome: string; sigla: string; categoria: string; descrizione: string; contesto?: string };

export const POSTER_W = 800;
export const POSTER_H = Math.round(POSTER_W / 0.68);

function casuale(seme: number) {
  let s = seme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const font = (peso: number, px: number, famiglia: string) => `${peso} ${px}px ${famiglia}`;

// Testo grande che riempie la larghezza disponibile
function sigla(x: CanvasRenderingContext2D, testo: string, famiglia: string, max: number, y: number, colore: string) {
  let px = 300;
  x.font = font(700, px, famiglia);
  while (x.measureText(testo).width > max && px > 60) {
    px -= 6;
    x.font = font(700, px, famiglia);
  }
  x.fillStyle = colore;
  x.textBaseline = "alphabetic";
  x.fillText(testo, 56, y);
  return px;
}

function hud(x: CanvasRenderingContext2D, s: Strumento, mono: string, colore: string) {
  x.fillStyle = colore;
  x.font = font(500, 24, mono);
  x.textBaseline = "top";
  x.fillText(`// ${s.categoria.toUpperCase()}`, 56, 52);
  x.textAlign = "right";
  x.fillText("STACK", POSTER_W - 56, 52);
  x.textAlign = "left";
  x.fillRect(56, POSTER_H - 64, POSTER_W - 112, 2);
}

const W = POSTER_W;
const H = POSTER_H;

const STILI: ((x: CanvasRenderingContext2D, s: Strumento, r: () => number, mono: string) => void)[] = [
  // Glitch: sigla spezzata in canali ciano e magenta con linee di scansione
  (x, s, r, mono) => {
    x.fillStyle = "#050508";
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = "screen";
    for (const [c, dx] of [["#00e5ff", -14], ["#ff2bd6", 14], ["#ffffff", 0]] as const) {
      x.save();
      x.translate(dx, 0);
      sigla(x, s.sigla, mono, W - 112, H * 0.62, c);
      x.restore();
    }
    x.globalCompositeOperation = "source-over";
    for (let i = 0; i < 14; i++) {
      const y = r() * H;
      const h = 6 + r() * 30;
      x.drawImage(x.canvas, 0, y, W, h, (r() - 0.5) * 80, y, W, h);
    }
    x.fillStyle = "rgb(0 0 0 / 0.35)";
    for (let y = 0; y < H; y += 5) x.fillRect(0, y, W, 2);
    hud(x, s, mono, "#9ff6ff");
  },
  // Liquido: goccia arancio e viola su un campo di stelle
  (x, s, r, mono) => {
    x.fillStyle = "#07060c";
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      x.fillStyle = `rgb(255 255 255 / ${0.2 + r() * 0.7})`;
      x.fillRect(r() * W, r() * H, 2, 2);
    }
    for (let i = 0; i < 6; i++) {
      const cx = W / 2 + (r() - 0.5) * 220;
      const cy = H * 0.42 + (r() - 0.5) * 220;
      const rad = 140 + r() * 120;
      const g = x.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, 10, cx, cy, rad);
      g.addColorStop(0, "#ffd18a");
      g.addColorStop(0.45, "#ff7a3d");
      g.addColorStop(1, "rgb(110 60 255 / 0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, rad, 0, Math.PI * 2);
      x.fill();
    }
    sigla(x, s.sigla, mono, W - 112, H - 110, "#f3f2ee");
    hud(x, s, mono, "#cbb8ff");
  },
  // Dither: sfumatura radiale resa a blocchi bianchi e neri
  (x, s, _r, mono) => {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const b = 14;
    x.fillStyle = "#f3f2ee";
    x.fillRect(0, 0, W, H);
    x.fillStyle = "#0b0b10";
    for (let yy = 0; yy < H; yy += b) {
      for (let xx = 0; xx < W; xx += b) {
        const d = Math.hypot(xx - W * 0.5, yy - H * 0.38) / (W * 0.62);
        const v = Math.min(1, d);
        const soglia = bayer[((yy / b) % 4) * 4 + ((xx / b) % 4)] / 16;
        if (v > soglia) x.fillRect(xx, yy, b, b);
      }
    }
    x.fillStyle = "#f3f2ee";
    x.fillRect(40, H - 250, W - 80, 170);
    sigla(x, s.sigla, mono, W - 112, H - 110, "#0b0b10");
    hud(x, s, mono, "#f3f2ee");
  },
  // Pixel: creatura simmetrica a blocchi su blu elettrico
  (x, s, r, mono) => {
    x.fillStyle = "#1f3cff";
    x.fillRect(0, 0, W, H);
    const n = 9;
    const p = 44;
    const ox = (W - n * p) / 2;
    const oy = H * 0.17;
    for (let yy = 0; yy < n; yy++) {
      for (let xx = 0; xx < Math.ceil(n / 2); xx++) {
        const v = r();
        if (v < 0.45) continue;
        x.fillStyle = v > 0.78 ? "#0b0b10" : "#ff3b3b";
        x.fillRect(ox + xx * p, oy + yy * p, p, p);
        x.fillRect(ox + (n - 1 - xx) * p, oy + yy * p, p, p);
      }
    }
    sigla(x, s.sigla, mono, W - 112, H - 110, "#f3f2ee");
    hud(x, s, mono, "#f3f2ee");
  },
  // Retino: punti neri su giallo acido e sigla enorme
  (x, s, _r, mono) => {
    x.fillStyle = "#e4ff3a";
    x.fillRect(0, 0, W, H);
    x.fillStyle = "#0b0b10";
    const passo = 22;
    for (let yy = passo / 2; yy < H; yy += passo) {
      for (let xx = passo / 2; xx < W; xx += passo) {
        const v = Math.max(0, 1 - Math.hypot(xx - W * 0.85, yy - H * 0.15) / (W * 0.9));
        x.beginPath();
        x.arc(xx, yy, v * passo * 0.48, 0, Math.PI * 2);
        x.fill();
      }
    }
    sigla(x, s.sigla, mono, W - 112, H * 0.7, "#0b0b10");
    hud(x, s, mono, "#0b0b10");
  },
  // Wireframe: pianeta di linee verdi
  (x, s, _r, mono) => {
    x.fillStyle = "#040806";
    x.fillRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H * 0.4;
    const R = W * 0.34;
    x.strokeStyle = "#39ff88";
    x.lineWidth = 2;
    for (let i = 1; i < 10; i++) {
      x.beginPath();
      x.ellipse(cx, cy, R * Math.sin((i / 10) * Math.PI), R, 0, 0, Math.PI * 2);
      x.stroke();
      const y = cy - R + (2 * R * i) / 10;
      const rx = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2));
      x.beginPath();
      x.ellipse(cx, y, rx, rx * 0.18, 0, 0, Math.PI * 2);
      x.stroke();
    }
    const g = x.createLinearGradient(0, cy + R * 0.7, 0, cy + R * 1.3);
    g.addColorStop(0, "rgb(57 255 136 / 0.35)");
    g.addColorStop(1, "rgb(57 255 136 / 0)");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cx, cy + R * 1.05, R * 1.1, R * 0.16, 0, 0, Math.PI * 2);
    x.fill();
    sigla(x, s.sigla, mono, W - 112, H - 110, "#39ff88");
    hud(x, s, mono, "#39ff88");
  },
  // Cromato: anelli metallici intrecciati
  (x, s, _r, mono) => {
    const sfondo = x.createLinearGradient(0, 0, 0, H);
    sfondo.addColorStop(0, "#14131a");
    sfondo.addColorStop(1, "#050508");
    x.fillStyle = sfondo;
    x.fillRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H * 0.4;
    for (let i = 0; i < 7; i++) {
      const g = x.createLinearGradient(cx - 260, cy - 260, cx + 260, cy + 260);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.35, "#7d7a8c");
      g.addColorStop(0.55, "#f0eef8");
      g.addColorStop(1, "#2a2a35");
      x.strokeStyle = g;
      x.lineWidth = 26;
      x.beginPath();
      x.ellipse(cx, cy, 230, 90, (i / 7) * Math.PI, 0, Math.PI * 2);
      x.stroke();
    }
    sigla(x, s.sigla, mono, W - 112, H - 110, "#e7e4ee");
    hud(x, s, mono, "#b9b6c6");
  },
];

export function disegnaPoster(s: Strumento, indice: number) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d");
  if (!x) return c;
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
  STILI[indice % STILI.length](x, s, casuale(indice * 977 + 13), mono);
  return c;
}
