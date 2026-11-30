"use client";

import { useReducedMotion } from "motion/react";
import Palco from "./Palco";
import { useLoopTime } from "./useLoopTime";

const TIPI = [
  { nome: "Ordine", colonna: "Ordini", colore: "#7c6cf0", icona: "M4 7h16l-1.5 12h-13zM9 7a3 3 0 0 1 6 0", avviso: "Ordini salvati nel gestionale" },
  { nome: "Fattura", colonna: "Fatture", colore: "#e0982a", icona: "M6 3h9l4 4v14H6zM9 12h7M9 16h5", avviso: "Fatture archiviate e inviate" },
  { nome: "Email", colonna: "Email", colore: "#1fae9c", icona: "M3 6h18v12H3zM3 7l9 6 9-6", avviso: "Risposte inviate ai clienti" },
];
const NOMI = ["Rossi", "Bianchi", "Verdi", "Russo", "Ferrari", "Esposito", "Romano", "Colombo", "Ricci"];

// Mucchio disordinato iniziale: [x, y, rotazione] del centro di ogni elemento
const MUCCHIO = [
  [74, 116, -12],
  [158, 102, 8],
  [238, 132, -6],
  [96, 176, 14],
  [176, 168, -18],
  [122, 236, 6],
  [222, 220, 12],
  [62, 266, -8],
  [176, 282, -4],
] as const;
const URGENTI = [1, 3, 6];

const TRASCINATO = 4;
const DESTINAZIONE_A_MANO = { x: 250, y: 262 };
const PRESA = 700;
const LASCIA = 2400;
const CLIC = 3150;
const ACCESO = CLIC + 100;
const PASSO = 330;
const SPARISCE = 10200;
const TOTAL = 10800;

const NASTRO = { x0: 34, x1: 430, y: 330 };
const SMISTA = { x: 470, y: 330 };
const COLONNE_X = [320, 395, 470];
const LARGHEZZA_COLONNA = 70;
const INTERRUTTORE = { x: 486, y: 16 };

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const clamp = (k: number) => Math.min(1, Math.max(0, k));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const inizioElemento = (i: number) => ACCESO + 200 + i * PASSO;
const fineElemento = (i: number) => inizioElemento(i) + 1350;
const passaggio = (i: number) => inizioElemento(i) + 950;

function mucchio(i: number, t: number) {
  const [x, y, r] = MUCCHIO[i];
  if (i === TRASCINATO && t > PRESA) {
    // Spostato a mano: lento e storto
    const k = ease(clamp((t - PRESA) / (LASCIA - PRESA)));
    const tremolio = t < LASCIA ? Math.sin(t / 90) * 3 : 0;
    return { x: mix(x, DESTINAZIONE_A_MANO.x, k), y: mix(y, DESTINAZIONE_A_MANO.y, k) + tremolio, r: r + k * 30 };
  }
  if (t >= ACCESO) return { x, y, r };
  return { x: x + Math.sin(t / 420 + i) * 1.5, y, r: r + Math.sin(t / 610 + i * 2) * 2.5 };
}

function posizione(i: number, t: number) {
  const inizio = inizioElemento(i);
  const p = mucchio(i, Math.min(t, inizio));
  if (t < inizio) return p;
  const k = t - inizio;
  if (k < 350) {
    const e = ease(k / 350);
    return { x: mix(p.x, NASTRO.x0, e), y: mix(p.y, NASTRO.y, e), r: mix(p.r, 0, e) };
  }
  if (k < 950) return { x: mix(NASTRO.x0, SMISTA.x - 32, (k - 350) / 600), y: NASTRO.y, r: 0 };
  const slot = { x: COLONNE_X[i % 3] + LARGHEZZA_COLONNA / 2, y: 124 + Math.floor(i / 3) * 44 };
  const e = ease(clamp((k - 950) / 400));
  return { x: mix(SMISTA.x - 32, slot.x, e), y: mix(SMISTA.y, slot.y, e) - Math.sin(e * Math.PI) * 30, r: 0 };
}

function Icona({ d, colore, size = 12 }: { d: string; colore: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colore} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" className="shrink-0">
      <path d={d} />
    </svg>
  );
}

function Stato({ acceso }: { acceso: boolean }) {
  return (
    <div className="absolute top-[18px] left-[20px] h-6 w-[300px]">
      {[false, true].map((on) => (
        <div
          key={String(on)}
          className="absolute inset-0 flex items-center gap-2 transition-all duration-500"
          style={{ opacity: acceso === on ? 1 : 0, translate: acceso === on ? "0 0" : `0 ${on ? 8 : -8}px` }}
        >
          <p className="font-display text-[15px] leading-6 font-bold uppercase">{on ? "Con automazione" : "Senza automazione"}</p>
          <span
            className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
            style={on ? { background: "#2f9e4418", color: "#2f9e44" } : { background: "#e5484d18", color: "#e5484d" }}
          >
            {on ? "Automatico" : "In ritardo"}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AutomationAnimation() {
  const { ref, t: tempo } = useLoopTime(TOTAL);
  // Con animazioni ridotte resta ferma sul risultato finale
  const t = useReducedMotion() ? fineElemento(8) + 600 : tempo;
  const acceso = t >= ACCESO;
  const visibile = t > 150 && t < SPARISCE;
  // L'elemento che sta attraversando lo smistatore, per mostrare dove lo manda
  const smistato = MUCCHIO.findIndex((_, i) => Math.abs(t - passaggio(i)) < 200);

  const verso = (fine: { x: number; y: number }, da: number, a: number, k = ease(clamp((t - da) / (a - da)))) => ({
    x: mix(DESTINAZIONE_A_MANO.x, fine.x, k),
    y: mix(DESTINAZIONE_A_MANO.y, fine.y, k),
  });
  const kArrivo = ease(clamp((t - 300) / (PRESA - 300)));
  const cursore =
    t < PRESA
      ? { x: mix(270, MUCCHIO[TRASCINATO][0], kArrivo), y: mix(320, MUCCHIO[TRASCINATO][1], kArrivo) }
      : t < LASCIA
        ? mucchio(TRASCINATO, t)
        : verso({ x: INTERRUTTORE.x + 26, y: INTERRUTTORE.y + 14 }, LASCIA + 200, CLIC - 100);

  return (
    <div ref={ref}>
      <Palco larghezza={560} altezza={400}>
        <div data-ingresso className="absolute inset-0 transition-opacity duration-500 in-data-[comparsa=1]:transition-none" style={{ opacity: visibile ? 1 : 0 }}>
          <Stato acceso={acceso} />
          <p className="absolute top-[22px] left-[396px] font-mono text-[10px] tracking-[0.08em] text-fg-muted uppercase">Automazione</p>
          <div
            className="absolute h-[26px] w-[52px] rounded-full shadow-[inset_0_1px_2px_rgb(11_11_16/0.15)] transition-colors duration-300"
            style={{ left: INTERRUTTORE.x, top: INTERRUTTORE.y, background: acceso ? "var(--violet-600)" : "var(--paper-300)" }}
          >
            <span className="absolute top-[3px] size-5 rounded-full bg-white shadow transition-[left] duration-300" style={{ left: acceso ? 29 : 3 }} />
          </div>

          {/* Colonne di arrivo */}
          {TIPI.map((tipo, c) => {
            const completa = t >= fineElemento(6 + c);
            return (
              <div
                key={tipo.nome}
                className="absolute rounded-xl border transition-colors duration-500"
                style={{
                  left: COLONNE_X[c],
                  top: 66,
                  width: LARGHEZZA_COLONNA,
                  height: 182,
                  borderColor: completa ? tipo.colore : "var(--paper-300)",
                  borderStyle: completa ? "solid" : "dashed",
                  background: completa ? `${tipo.colore}12` : "rgb(255 255 255 / 0.35)",
                }}
              >
                <p className="flex items-center justify-center gap-1 pt-2 text-[10px] font-semibold">
                  <Icona d={tipo.icona} colore={tipo.colore} size={10} />
                  {tipo.colonna}
                </p>
              </div>
            );
          })}

          {/* Notifiche: compaiono quando una colonna è completa */}
          {TIPI.map((tipo, c) => {
            const on = t >= fineElemento(6 + c) + 100;
            return (
              <div
                key={tipo.avviso}
                className="absolute flex h-10 w-[262px] items-center gap-2.5 rounded-xl border border-line bg-white px-3 shadow-[0_10px_24px_-14px_rgb(11_11_16/0.4)] transition-all duration-500 ease-out"
                style={{ left: 24, top: 96 + c * 50, opacity: on ? 1 : 0, translate: on ? "0 0" : "-24px 0" }}
              >
                <span className="grid size-6 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: tipo.colore }}>
                  ✓
                </span>
                {/* Colori scuri espliciti: la card è bianca anche sullo sfondo scuro del sito */}
                <span className="min-w-0 flex-1">
                  <b className="block text-[10.5px] leading-tight text-(--ink-950)">{tipo.avviso}</b>
                  <span className="text-[9px] text-(--paper-600)">adesso · automatico</span>
                </span>
              </div>
            );
          })}

          {/* Nastro e smistatore */}
          <div
            className="absolute h-6 rounded-full border border-line transition-opacity duration-500"
            style={{
              left: NASTRO.x0 - 20,
              top: NASTRO.y - 12,
              width: NASTRO.x1 - NASTRO.x0 + 40,
              background: "repeating-linear-gradient(90deg, var(--paper-300) 0 2px, transparent 2px 18px), var(--paper-50)",
              backgroundPosition: acceso ? `${(t - ACCESO) * 0.07}px 0` : "0 0",
              opacity: acceso ? 1 : 0.5,
            }}
          />
          <div
            className="absolute grid size-12 place-items-center rounded-full transition-[background-color,color,scale] duration-200"
            // Viola come l'interruttore: il nero spariva sullo sfondo scuro del sito
            style={{
              left: SMISTA.x - 24,
              top: SMISTA.y - 24,
              background: acceso ? "var(--violet-600)" : "var(--paper-300)",
              color: acceso ? "#fff" : "var(--ink-950)",
              scale: smistato >= 0 ? 1.12 : 1,
            }}
          >
            <span className="font-display text-[13px] font-bold">IA</span>
          </div>
          {smistato >= 0 && (
            <span
              className="absolute -translate-x-1/2 rounded-full px-2 py-0.5 text-[9px] font-semibold whitespace-nowrap text-white"
              style={{ left: SMISTA.x, top: SMISTA.y - 48, background: TIPI[smistato % 3].colore }}
            >
              → {TIPI[smistato % 3].colonna}
            </span>
          )}

          {/* Elementi da smistare */}
          {MUCCHIO.map((_, i) => {
            const tipo = TIPI[i % 3];
            const p = posizione(i, t);
            const arrivato = t >= fineElemento(i);
            return (
              <div
                key={i}
                className="absolute flex h-9 w-16 items-center gap-1.5 rounded-lg border bg-white px-1.5 shadow-[0_6px_14px_-8px_rgb(11_11_16/0.35)]"
                style={{
                  left: p.x - 32,
                  top: p.y - 18,
                  rotate: `${p.r}deg`,
                  borderColor: arrivato ? tipo.colore : "var(--paper-300)",
                  zIndex: i === TRASCINATO && t > PRESA && t < LASCIA ? 2 : 1,
                }}
              >
                <Icona d={tipo.icona} colore={tipo.colore} />
                <span className="min-w-0 leading-[1.15]">
                  <b className="block text-[9px] text-(--ink-950)">{tipo.nome}</b>
                  <span className="block truncate text-[8px] text-(--paper-600)">{NOMI[i]}</span>
                </span>
                {URGENTI.includes(i) && !acceso && <i className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-white bg-[#e5484d]" />}
              </div>
            );
          })}

          {/* Cursore: prima il lavoro a mano, poi il clic sull'interruttore */}
          <div className="absolute z-10 transition-opacity duration-300" style={{ left: cursore.x, top: cursore.y, opacity: t > 300 && t < CLIC + 350 ? 1 : 0 }}>
            <svg
              width="16"
              height="18"
              viewBox="0 0 16 18"
              className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)] transition-[scale] duration-150"
              style={{ scale: Math.abs(t - CLIC) < 90 ? 0.8 : 1 }}
            >
              <path d="M1 1l13 7.5-5.8 1.6L5.6 16z" fill="var(--ink-950)" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            <span className="absolute top-[15px] left-[11px] rounded-full bg-(--ink-950) px-2 py-[3px] text-[9.5px] font-semibold whitespace-nowrap text-white">Tu</span>
          </div>
        </div>
      </Palco>
    </div>
  );
}
