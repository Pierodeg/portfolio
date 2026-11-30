"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type Props = { testo: string; id?: string; className?: string };

// Spazio intorno al titolo da cui partono le particelle
const MARGINE = 48;
const DURATA = 1500;

// Disegna le parole nella loro posizione reale (rispettando gli a capo) e ne ricava i punti
function avviaParticelle(titolo: HTMLElement, canvas: HTMLCanvasElement, fine: () => void) {
  const box = titolo.getBoundingClientRect();
  // Ai lati il margine si ferma al bordo dello schermo, così il canvas non allarga la pagina
  const sinistra = Math.floor(Math.min(MARGINE, Math.max(0, box.left)));
  const destra = Math.floor(Math.min(MARGINE, Math.max(0, document.documentElement.clientWidth - box.right)));
  const w = Math.ceil(box.width + sinistra + destra);
  const h = Math.ceil(box.height + MARGINE * 2);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.left = `${-sinistra}px`;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d");
  const fuori = document.createElement("canvas");
  fuori.width = w;
  fuori.height = h;
  const o = fuori.getContext("2d", { willReadFrequently: true });
  if (!ctx || !o) {
    fine();
    return () => {};
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const stile = getComputedStyle(titolo);
  o.font = `${stile.fontWeight} ${stile.fontSize} ${stile.fontFamily}`;
  o.letterSpacing = stile.letterSpacing;
  o.textBaseline = "middle";
  for (const parola of titolo.querySelectorAll<HTMLElement>("[data-parola]")) {
    const r = parola.getBoundingClientRect();
    const testo = stile.textTransform === "uppercase" ? (parola.textContent ?? "").toUpperCase() : (parola.textContent ?? "");
    o.fillText(testo, r.left - box.left + sinistra, r.top - box.top + MARGINE + r.height / 2);
  }

  const pixel = o.getImageData(0, 0, w, h).data;
  const passo = Math.max(2, Math.round(parseFloat(stile.fontSize) / 14));
  const punti: { tx: number; ty: number; sx: number; sy: number; ritardo: number; viola: boolean }[] = [];
  for (let y = 0; y < h; y += passo) {
    for (let x = 0; x < w; x += passo) {
      if (pixel[(y * w + x) * 4 + 3] > 128) {
        punti.push({ tx: x, ty: y, sx: Math.random() * w, sy: Math.random() * h, ritardo: Math.random() * 0.35, viola: Math.random() < 0.2 });
      }
    }
  }

  const colore = stile.color;
  const viola = stile.getPropertyValue("--accent").trim() || colore;
  const inizio = performance.now();
  let frame = 0;
  const disegna = (ora: number) => {
    const p = (ora - inizio) / DURATA;
    ctx.clearRect(0, 0, w, h);
    for (const gruppo of [false, true]) {
      ctx.fillStyle = gruppo ? viola : colore;
      for (const q of punti) {
        if (q.viola !== gruppo) continue;
        let k = Math.min(1, Math.max(0, (p - q.ritardo) / 0.65));
        k = 1 - (1 - k) ** 3;
        ctx.globalAlpha = 0.35 + 0.65 * k;
        ctx.fillRect(q.sx + (q.tx - q.sx) * k, q.sy + (q.ty - q.sy) * k, 1.5, 1.5);
      }
    }
    ctx.globalAlpha = 1;
    if (p < 1) frame = requestAnimationFrame(disegna);
    else fine();
  };
  frame = requestAnimationFrame(disegna);
  return () => cancelAnimationFrame(frame);
}

/** Titolo (h2) che si forma da particelle quando entra nello schermo, poi diventa testo vero */
export default function TitoloParticelle({ testo, id, className = "" }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const visibile = useInView(ref, { once: true, amount: 0.6 });
  const [formato, setFormato] = useState(false);

  useEffect(() => {
    if (!visibile || formato) return;
    if (reduce) {
      const raf = requestAnimationFrame(() => setFormato(true));
      return () => cancelAnimationFrame(raf);
    }
    let ferma = () => {};
    let annullato = false;
    document.fonts.ready.then(() => {
      if (annullato || !ref.current || !canvasRef.current) return;
      ferma = avviaParticelle(ref.current, canvasRef.current, () => setFormato(true));
    });
    // Sicurezza: il titolo non deve mai restare invisibile
    const sicurezza = setTimeout(() => setFormato(true), DURATA + 1000);
    return () => {
      annullato = true;
      ferma();
      clearTimeout(sicurezza);
    };
  }, [visibile, formato, reduce]);

  const parole = testo.split(" ");

  return (
    <div className="relative">
      <h2 ref={ref} id={id} className={`transition-opacity duration-500 ${formato ? "opacity-100" : "opacity-0"} ${className}`}>
        {parole.map((parola, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span data-parola>{parola}</span>
          </span>
        ))}
      </h2>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute transition-opacity duration-500 ${formato ? "opacity-0" : "opacity-100"}`}
        style={{ left: -MARGINE, top: -MARGINE, width: 0, height: 0 }}
        // Finita la dissolvenza non occupa più spazio
        onTransitionEnd={(e) => {
          if (!formato) return;
          e.currentTarget.style.width = "0px";
          e.currentTarget.style.height = "0px";
        }}
      />
    </div>
  );
}
