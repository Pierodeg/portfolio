"use client";

import { useEffect, useRef } from "react";

const GRANA = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.7 0 0 0 -0.6'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;

const COLORE = "207,205,224";
// Punti per pixel: circa 230 in uno schermo 1280×800, quanti se ne vedevano nell'hero
const DENSITA = 230 / (1280 * 800);
const TAN15 = Math.tan((15 * Math.PI) / 180);

type Granello = { x: number; y: number; d: number; r: number };

// Stessa polvere della scena del busto: profondità d (6,8-14,8) e un solo numero casuale r per misura, velocità e luce
const nuovo = (y = Math.random()): Granello => ({ x: Math.random(), y, d: 6.77 + Math.random() * 8, r: Math.random() });

/** Fondo di tutto il sito: polvere chiara che sale dietro i contenuti e grana leggera sopra */
export default function SfondoNotte() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const sprite = document.createElement("canvas");
    const s = sprite.getContext("2d");
    if (!canvas || !ctx || !s) return;
    const ridotto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Il punto sfumato si disegna una volta e poi si ricopia
    sprite.width = sprite.height = 32;
    const g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(${COLORE},${i === 8 ? 0 : Math.exp(-4 * (i / 8) ** 2)})`);
    s.fillStyle = g;
    s.fillRect(0, 0, 32, 32);

    let w = 0;
    let h = 0;
    let granelli: Granello[] = [];
    let frame = 0;
    let ultimo = 0;
    let t = 0;

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.width;
      h = box.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const quanti = Math.round(w * h * DENSITA);
      granelli = granelli.slice(0, quanti);
      while (granelli.length < quanti) granelli.push(nuovo());
      if (ridotto) disegna(0);
    };

    function disegna(dt: number) {
      t += dt;
      // Compare piano, come la polvere dell'hero all'avvio
      const acceso = ridotto ? 1 : 1 - Math.exp(-0.8 * t);
      ctx!.clearRect(0, 0, w, h);
      for (const p of granelli) {
        // Pixel per unità della scena a quella profondità
        const scala = h / (2 * p.d * TAN15);
        p.y -= ((0.03 + p.r * 0.05) * scala * dt) / h;
        if (p.y < -0.02) Object.assign(p, nuovo(1.02));
        const lato = (22 * (0.5 + p.r)) / p.d;
        const x = p.x * w + Math.sin(t * 0.2 + p.r * 40) * 0.15 * scala;
        ctx!.globalAlpha = (0.1 + p.r * 0.18) * acceso;
        ctx!.drawImage(sprite, x - lato / 2, p.y * h - lato / 2, lato, lato);
      }
      ctx!.globalAlpha = 1;
    }

    const anima = (ora: number) => {
      disegna(Math.min(0.05, (ora - (ultimo || ora)) / 1000));
      ultimo = ora;
      frame = requestAnimationFrame(anima);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    if (!ridotto) frame = requestAnimationFrame(anima);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <>
      {/* h-lvh: copre anche lo spazio lasciato dalla barra del browser mobile quando si nasconde */}
      <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-lvh w-full" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] opacity-5 invert" style={{ backgroundImage: GRANA }} />
    </>
  );
}
