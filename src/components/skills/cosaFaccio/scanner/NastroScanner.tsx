"use client";

import { useEffect, useRef } from "react";
import { SITI } from "./siti";

// Viola dal più carico al più chiaro: vicino alla linea i più carichi, sulla card un po' di tutto
const PALETTE = ["#3d2fb3", "#5b4bd6", "#6a5ae6", "#8b7cf6", "#a99cff", "#d2caff", "#f0edff"];

// Colori dell'editor, come in CodeAnimation: il primo pezzo che combacia vince
const REGOLE: [RegExp, string][] = [
  [/^(<!--.*?-->|\/\/.*)/, "#6f6e7a"],
  [/^("[^"]*"|'[^']*'|`[^`]*`)/, "#e9c46a"],
  [/^(<\/?[A-Za-z][\w.]*|\/?>)/, "#a99cff"],
  [/^(import|from|export|default|function|async|await|const|return)\b/, "#7fd1c7"],
  [/^[\w-]+(?==)/, "#a3a2ad"],
  [/^(=>|[{}()=;,.])/, "#6f6e7a"],
];
const TESTO = "#e7e5ef";
function colora(riga: string) {
  const pezzi: { t: string; c: string }[] = [];
  let resto = riga;
  let semplice = "";
  while (resto) {
    const regola = REGOLE.find(([re]) => re.test(resto));
    const m = regola && resto.match(regola[0]);
    if (regola && m?.[0]) {
      if (semplice) pezzi.push({ t: semplice, c: TESTO });
      semplice = "";
      pezzi.push({ t: m[0], c: regola[1] });
      resto = resto.slice(m[0].length);
    } else {
      semplice += resto[0];
      resto = resto.slice(1);
    }
  }
  if (semplice) pezzi.push({ t: semplice, c: TESTO });
  return pezzi;
}
const RIGHE = SITI.map((s) => s.codice.split("\n").map(colora));

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (a: number, b: number) => ((a % b) + b) % b;
// Hash intero a 32 bit: lo stesso punto della card ha sempre lo stesso pixel
const hash = (a: number, b: number, c: number) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

type Scintilla = { x: number; y: number; vx: number; vy: number; vita: number; taglia: number; colore: string };

/** Nastro di siti che scorre: passando la linea viola ogni pagina si sfalda in pixel e diventa il suo codice */
export default function NastroScanner() {
  const nastroRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lineaRef = useRef<HTMLDivElement>(null);
  const numeroRef = useRef<HTMLSpanElement>(null);
  const dominioRef = useRef<HTMLSpanElement>(null);
  const carteRef = useRef<(HTMLDivElement | null)[]>([]);
  const codiciRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const nastro = nastroRef.current;
    const canvas = canvasRef.current;
    const linea = lineaRef.current;
    const ctx = canvas?.getContext("2d");
    // Copie: allo smontaggio React azzera i ref prima che parta la pulizia di questo effetto
    const carte = [...carteRef.current];
    const codici = [...codiciRef.current];
    if (!nastro || !canvas || !linea || !ctx || carte.some((c) => !c) || codici.some((c) => !c)) return;
    const ridotto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = SITI.length;

    let W = 0;
    let H = 0;
    let cw = 0;
    let ch = 0;
    let top = 0;
    let span = 0;
    let L = 0;
    let raggio = 0;
    const misura = () => {
      const r = nastro.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      cw = carte[0]!.offsetWidth;
      ch = carte[0]!.offsetHeight;
      top = carte[0]!.offsetTop;
      span = cw * 1.1;
      L = W / 2;
      raggio = cw * 0.035;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const k = cw / 660;
      linea.style.top = `${top - 14 * k}px`;
      linea.style.height = `${ch + 40 * k}px`;
    };
    misura();

    // La prima card parte già a un terzo della linea
    let off = L - 0.3 * cw;
    const auto = ridotto ? 0 : -0.085 * W;
    let vel = auto;
    let sopra = false;
    let rallenta = 0;
    let trascina = false;
    let ultimoX = 0;
    let ultimoT = 0;
    let mostrato = 0;
    let inPassaggio = -1;
    const scintille: Scintilla[] = [];

    const onDown = (e: PointerEvent) => {
      trascina = true;
      ultimoX = e.clientX;
      ultimoT = performance.now();
      nastro.setPointerCapture(e.pointerId);
      nastro.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!trascina) return;
      const ora = performance.now();
      const dx = e.clientX - ultimoX;
      off += dx;
      vel = (dx / Math.max(8, ora - ultimoT)) * 1000 * 0.8 + vel * 0.2;
      ultimoX = e.clientX;
      ultimoT = ora;
    };
    const onUp = () => {
      trascina = false;
      nastro.style.cursor = "";
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") sopra = true;
    };
    const onLeave = () => {
      sopra = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) vel -= e.deltaX * 6;
    };

    const pixel = (x: number, i: number, cut: number, t: number) => {
      // Pixel su una griglia di 3px fissata alla card: viaggiano con lei e si diradano a 30% di card dalla linea
      const R = cw * 0.3;
      const righe = Math.ceil(ch / 3);
      const da = Math.floor(cut / 3);
      const a = Math.min(Math.ceil(cw / 3), Math.ceil((cut + R) / 3));
      for (let gx = da; gx < a; gx++) {
        const sx = x + gx * 3;
        const d = sx - L;
        if (d < 0) continue;
        const p = (1 - d / R) ** 1.7;
        for (let row = -5; row < righe + 5; row++) {
          const dentro = row >= 0 && row < righe;
          const fuori = row < 0 ? -row : row - righe + 1;
          const soglia = dentro ? p * 0.92 : p * 0.16 * (1 - fuori / 5);
          if (hash(gx, row, i) >= soglia) continue;
          if (!ridotto && hash(gx, row, Math.floor(t * 9) + 97) < 0.22) continue;
          const h2 = hash(row, gx, i + 31);
          ctx.fillStyle = PALETTE[d < 10 ? 1 + Math.floor(h2 * 3) : Math.floor(h2 * h2 * 7)];
          const s = 1.1 + h2 * 1.7;
          const j = ridotto ? 0 : 1.6;
          ctx.fillRect(sx + (hash(gx, row, 7) - 0.5) * j, top + row * 3 + (hash(row, gx, 11) - 0.5) * j, s, s);
        }
      }
    };

    let frame = 0;
    let ultimo = performance.now();
    let t = 0;
    const passo = (dt: number) => {
      t += dt;
      rallenta += ((sopra ? 1 : 0) - rallenta) * (1 - Math.exp(-4 * dt));
      // Mentre i punti della foto lo scoprono (data-comparsa) resta fermo nella posa che hanno disegnato;
      // da fermo la velocità si azzera, così poi riparte accelerando
      const fermo = nastro.closest('[data-comparsa="1"]') !== null;
      if (fermo && !trascina) vel = 0;
      else if (!trascina) {
        vel += (auto * (1 - 0.65 * rallenta) - vel) * (1 - Math.exp(-2.2 * dt));
        off += vel * dt;
      }

      ctx.clearRect(0, 0, W, H);
      const periodo = span * n;
      let passa = -1;
      let progresso = 0;
      for (let i = 0; i < n; i++) {
        const x = mod(off + i * span + span, periodo) - span;
        const cut = clamp(L - x, 0, cw);
        const carta = carte[i]!;
        const codice = codici[i]!;
        carta.style.transform = codice.style.transform = `translate3d(${x}px,0,0)`;
        carta.style.clipPath = cut > 0 ? `inset(0 0 0 ${cut}px round 0 ${raggio}px ${raggio}px 0)` : "";
        carta.style.maskImage = cut > 0 ? `linear-gradient(90deg,transparent ${cut}px,#000 ${cut + 26}px)` : "";
        codice.style.clipPath = `inset(0 ${cw - cut}px 0 0)`;
        codice.style.visibility = cut > 0 ? "visible" : "hidden";
        if (cut > 0 && cut < cw) {
          passa = i;
          progresso = cut / cw;
        }
        // Velo e pixel solo mentre la card attraversa la linea
        if (cut > 0 && x + cw > L) {
          const largo = Math.min(150, x + cw - L);
          const velo = ctx.createLinearGradient(L, 0, L + 150, 0);
          velo.addColorStop(0, "rgba(139,124,246,0.38)");
          velo.addColorStop(1, "rgba(139,124,246,0)");
          ctx.fillStyle = velo;
          ctx.fillRect(L, top, largo, ch);
          pixel(x, i, cut, t);
          // Scintille che si staccano dalla linea
          for (let k = 0; k < 3 && !ridotto; k++) {
            if (Math.random() > 0.7) continue;
            scintille.push({
              x: L + Math.random() * 30,
              y: top - 10 + Math.random() * (ch + 20),
              vx: -30 + Math.random() * 70 + vel * 0.6,
              vy: (Math.random() - 0.5) * 50,
              vita: 0.3 + Math.random() * 0.8,
              taglia: 0.8 + Math.random() * 1.8,
              colore: PALETTE[Math.floor(Math.random() * PALETTE.length)],
            });
          }
        }
      }
      for (let k = scintille.length - 1; k >= 0; k--) {
        const s = scintille[k];
        s.vita -= dt;
        if (s.vita <= 0) {
          scintille.splice(k, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx.globalAlpha = Math.min(1, s.vita * 2.2);
        ctx.fillStyle = s.colore;
        ctx.fillRect(s.x, s.y, s.taglia, s.taglia);
      }
      ctx.globalAlpha = 1;

      // Contatore: le righe di codice della pagina che sta passando
      if (passa >= 0) {
        const bersaglio = SITI[passa].righe * progresso;
        if (passa !== inPassaggio) {
          inPassaggio = passa;
          mostrato = bersaglio;
          if (dominioRef.current) dominioRef.current.textContent = SITI[passa].dominio;
        }
        mostrato += (bersaglio - mostrato) * Math.min(1, dt * 14);
        if (numeroRef.current) numeroRef.current.textContent = String(Math.round(mostrato));
      }
    };
    const loop = (ora: number) => {
      passo(Math.min(0.05, (ora - ultimo) / 1000));
      ultimo = ora;
      frame = requestAnimationFrame(loop);
    };
    // Primo fotogramma subito, anche fuori dallo schermo: le card hanno già la loro posizione iniziale
    passo(0);

    const avvia = () => {
      if (frame) return;
      ultimo = performance.now();
      frame = requestAnimationFrame(loop);
    };
    const ferma = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const resizeObserver = new ResizeObserver(misura);
    resizeObserver.observe(nastro);
    // Fuori dallo schermo il nastro si ferma
    const viewObserver = new IntersectionObserver(([e]) => (e.isIntersecting ? avvia() : ferma()));
    viewObserver.observe(nastro);
    nastro.addEventListener("pointerdown", onDown);
    nastro.addEventListener("pointermove", onMove);
    nastro.addEventListener("pointerup", onUp);
    nastro.addEventListener("pointercancel", onUp);
    nastro.addEventListener("pointerenter", onEnter);
    nastro.addEventListener("pointerleave", onLeave);
    nastro.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      ferma();
      resizeObserver.disconnect();
      viewObserver.disconnect();
      nastro.removeEventListener("pointerdown", onDown);
      nastro.removeEventListener("pointermove", onMove);
      nastro.removeEventListener("pointerup", onUp);
      nastro.removeEventListener("pointercancel", onUp);
      nastro.removeEventListener("pointerenter", onEnter);
      nastro.removeEventListener("pointerleave", onLeave);
      nastro.removeEventListener("wheel", onWheel);
    };
  }, []);

  const carta = "absolute top-[26%] left-0 aspect-[1.55] w-(--cw) will-change-transform";

  return (
    <div
      ref={nastroRef}
      aria-hidden="true"
      className="relative aspect-[1.4] w-full cursor-grab touch-pan-y overflow-hidden select-none [--cw:62%] max-[760px]:[--cw:78%]"
    >
      {/* Il codice, dentro il file della pagina: compare dove la card è già passata e sfuma verso sinistra */}
      <div className="absolute inset-0 [mask-image:linear-gradient(90deg,transparent_0,#000_30%)]">
        {SITI.map((s, i) => (
          <div
            key={s.id}
            ref={(el) => {
              codiciRef.current[i] = el;
            }}
            className={`${carta} invisible @container overflow-hidden rounded-[3.5%/5.4%] border border-[#2a2a35] bg-[#15151c] font-mono`}
          >
            <div className="flex h-[6cqw] items-center gap-[0.9cqw] border-b border-[#2a2a35] px-[2.4cqw]">
              {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                <i key={c} className="size-[1.1cqw] rounded-full" style={{ background: c }} />
              ))}
              <span className="ml-[1.8cqw] text-[1.4cqw] text-[#f3f2ee]">{s.file}</span>
              <span className="ml-auto text-[1.3cqw] text-[#6f6e7a]">
                {s.righe} righe · {s.dominio}
              </span>
            </div>
            <div className="px-[2cqw] pt-[1.4cqw] text-[1.45cqw] leading-[1.5] whitespace-pre">
              {RIGHE[i].map((pezzi, r) => (
                <div key={r} className="flex min-h-[1.5em]">
                  <span className="mr-[2cqw] w-[2.6cqw] shrink-0 text-right text-[#4a4a58]">{r + 1}</span>
                  <span>
                    {pezzi.map((p, k) => (
                      <span key={k} style={{ color: p.c }}>
                        {p.t}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {SITI.map((s, i) => (
        <div
          key={s.id}
          ref={(el) => {
            carteRef.current[i] = el;
          }}
          className={`${carta} @container overflow-hidden rounded-[3.5%/5.4%]`}
        >
          {s.carta}
        </div>
      ))}

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 block h-full w-full" />

      {/* Linea dello scanner: il bagliore si allarga solo verso le card */}
      <div ref={lineaRef} className="pointer-events-none absolute left-1/2 w-0">
        <i className="absolute inset-y-0 -left-[2px] w-1 rounded bg-[linear-gradient(#a99cff,#5b4bd6_12%,#5b4bd6_88%,#a99cff)] shadow-[0_0_10px_2px_rgb(91_75_214/0.8),0_0_34px_10px_rgb(139_124_246/0.35)]" />
        <b className="absolute top-[4%] bottom-[4%] left-0 w-[42px] bg-[linear-gradient(90deg,rgb(139_124_246/0.5),transparent)] blur-[6px]" />
      </div>

      <div className="pointer-events-none absolute top-[3%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
        <span className="text-[11.5px] text-fg-muted">Righe di codice</span>
        <span className="flex h-[26px] overflow-hidden rounded-full font-mono text-[12.5px] shadow-[0_0_18px_rgb(91_75_214/0.35)]">
          <span ref={numeroRef} className="flex min-w-[6ch] items-center justify-end bg-[#5b4bd6] pr-[11px] pl-[13px] text-white tabular-nums">
            0
          </span>
          <span ref={dominioRef} className="flex items-center bg-[#e4dffd] pr-[12px] pl-[10px] text-[11px] text-[#4334b8]">
            {SITI[0].dominio}
          </span>
        </span>
      </div>
    </div>
  );
}
