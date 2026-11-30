"use client";

import { useEffect, useId, useMemo, useState, useSyncExternalStore, type RefObject } from "react";

// Larghezza della fascia lungo il bordo in cui la luce si piega, in px
const BORDO = 20;
// Spostamento ai bordi per rosso, verde e blu: sono diversi, così la luce si separa in frange colorate
const SPOSTAMENTI = [-110, -124, -138];
const CANALI = ["1 0 0 0 0 0 0 0 0 0 0 0 0 0 0", "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0", "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0"];

// Mappa di spostamento per un rettangolo arrotondato: rosso e verde dicono di quanto spostare in x e y.
// Al centro non si sposta niente, verso il bordo sempre di più lungo la normale
function mappa(w: number, h: number, raggio: number) {
  const tela = document.createElement("canvas");
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d");
  if (!ctx) return null;
  const r = Math.min(raggio, w / 2, h / 2);
  const img = ctx.createImageData(w, h);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const cx = px + 0.5 - w / 2;
      const cy = py + 0.5 - h / 2;
      const qx = Math.abs(cx) - (w / 2 - r);
      const qy = Math.abs(cy) - (h / 2 - r);
      const fx = Math.max(qx, 0);
      const fy = Math.max(qy, 0);
      const dentro = -(Math.hypot(fx, fy) + Math.min(Math.max(qx, qy), 0) - r);
      let dx = 0;
      let dy = 0;
      if (dentro >= 0 && dentro < BORDO) {
        let nx = qx > qy ? 1 : 0;
        let ny = qx > qy ? 0 : 1;
        if (fx > 0 || fy > 0) {
          const l = Math.hypot(fx, fy) || 1;
          nx = fx / l;
          ny = fy / l;
        }
        const t = (1 - dentro / BORDO) ** 2;
        dx = nx * Math.sign(cx) * t;
        dy = ny * Math.sign(cy) * t;
      }
      const i = (py * w + px) * 4;
      img.data[i] = 128 + dx * 127;
      img.data[i + 1] = 128 + dy * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tela.toDataURL();
}

// I filtri SVG dentro backdrop-filter funzionano solo nei browser Chromium (Chrome, Edge).
// userAgentData c'è solo su https e localhost: altrove (es. il telefono sull'IP di casa) si guarda lo user agent
const chromium = () => {
  const dati = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData;
  return dati ? dati.brands.some((b) => b.brand === "Chromium") : /Chrome\/\d/.test(navigator.userAgent);
};
// Il browser non cambia: niente da ascoltare
const nessunAvviso = () => () => {};

/**
 * Vetro liquido per l'elemento in `ref`: i bordi piegano ciò che sta dietro e lo separano in rosso, verde e blu.
 * Restituisce il filtro da mettere nella pagina e lo stile da dare all'elemento; fuori da Chromium niente,
 * e resta il vetro sfocato dell'elemento. `attivo` falso toglie l'effetto (es. barra trasparente)
 */
export function useVetroLiquido(ref: RefObject<HTMLElement | null>, raggio: number, attivo = true) {
  const id = `vetro-${useId().replace(/[^\w-]/g, "")}`;
  // Sul server non si sa: il vetro liquido arriva dopo l'idratazione
  const supporta = useSyncExternalStore(nessunAvviso, chromium, () => false);
  const [misura, setMisura] = useState<{ w: number; h: number } | null>(null);

  // La mappa segue le misure dell'elemento (la barra si stringe scorrendo e si allunga col menu aperto)
  useEffect(() => {
    const el = ref.current;
    if (!el || !supporta) return;
    let frame = 0;
    const leggi = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setMisura({ w: el.offsetWidth, h: el.offsetHeight }));
    };
    leggi();
    const ro = new ResizeObserver(leggi);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [ref, supporta]);

  const href = useMemo(() => (misura && misura.w > 0 && misura.h > 0 ? mappa(misura.w, misura.h, raggio) : null), [misura, raggio]);
  const pronto = supporta && misura && href;

  const filtro = pronto ? (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={href} x="0" y="0" width={misura.w} height={misura.h} preserveAspectRatio="none" result="mappa" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="sfocato" />
        {SPOSTAMENTI.map((scala, i) => (
          <feDisplacementMap key={`d${i}`} in="sfocato" in2="mappa" scale={scala} xChannelSelector="R" yChannelSelector="G" result={`s${i}`} />
        ))}
        {CANALI.map((canale, i) => (
          <feColorMatrix key={`c${i}`} in={`s${i}`} type="matrix" values={`${canale} 0 0 0 1 0`} result={`c${i}`} />
        ))}
        <feBlend in="c0" in2="c1" mode="screen" result="rg" />
        <feBlend in="rg" in2="c2" mode="screen" />
      </filter>
    </svg>
  ) : null;

  return {
    filtro,
    stile: pronto && attivo ? { backdropFilter: `url(#${id}) saturate(1.6)` } : undefined,
  };
}
