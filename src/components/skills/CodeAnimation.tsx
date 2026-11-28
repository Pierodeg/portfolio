"use client";

import { useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import Palco from "./Palco";
import { useLoopTime } from "./useLoopTime";

type Tipo = "p" | "t" | "a" | "s" | "x";
const COLORI: Record<Tipo, string> = { p: "#6f6e7a", t: "#a99cff", a: "#a3a2ad", s: "#e9c46a", x: "#f3f2ee" };

// Codice scritto nell'editor: ogni riga è una lista di [tipo, testo]
const CODICE: [Tipo, string][][] = [
  [["p", "<"], ["t", "Pagina"], ["p", ">"]],
  [["x", "  "], ["p", "<"], ["t", "Navbar"], ["a", " logo="], ["s", '"Studio"'], ["p", " />"]],
  [["x", "  "], ["p", "<"], ["t", "Hero"], ["a", " titolo="], ["s", '"Siti che vendono"'], ["p", " />"]],
  [["x", "  "], ["p", "<"], ["t", "Foto"], ["a", " src="], ["s", '"montagna.jpg"'], ["p", " />"]],
  [["x", "  "], ["p", "<"], ["t", "Servizi"], ["p", ">"]],
  [["x", "    "], ["p", "<"], ["t", "Card"], ["a", " titolo="], ["s", '"Siti web"'], ["p", " />"]],
  [["x", "    "], ["p", "<"], ["t", "Card"], ["a", " titolo="], ["s", '"App"'], ["p", " />"]],
  [["x", "    "], ["p", "<"], ["t", "Card"], ["a", " titolo="], ["s", '"Automazioni"'], ["p", " />"]],
  [["x", "  "], ["p", "</"], ["t", "Servizi"], ["p", ">"]],
  [["x", "  "], ["p", "<"], ["t", "Bottone"], ["p", ">"], ["x", "Contattami"], ["p", "</"], ["t", "Bottone"], ["p", ">"]],
  [["p", "</"], ["t", "Pagina"], ["p", ">"]],
];
const lunghezze = CODICE.map((r) => r.reduce((n, [, s]) => n + s.length, 0) + 1);
const FINE_RIGA = lunghezze.map((_, i) => lunghezze.slice(0, i + 1).reduce((a, b) => a + b, 0));
// Per ogni pezzo di codice, quanti caratteri sono già stati scritti prima di lui
const PARTI = CODICE.map((riga, i) => {
  let da = FINE_RIGA[i] - lunghezze[i];
  return riga.map(([tipo, s]) => {
    const parte = { tipo, s, da };
    da += s.length;
    return parte;
  });
});

const INIZIO = 400;
const CHAR_MS = 22;
const SCRITTO = INIZIO + FINE_RIGA[FINE_RIGA.length - 1] * CHAR_MS;
const TELEFONO = SCRITTO + 900;
const SPARISCE = TELEFONO + 3600;
const TOTAL = SPARISCE + 700;

type Box = [number, number, number, number];
const SERVIZI = [
  { titolo: "Siti web", icona: "M3 5h18v14H3zM3 9h18" },
  { titolo: "App", icona: "M8 2h8v20H8zM11 18h2" },
  { titolo: "Automazioni", icona: "M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4" },
];

// Pezzi dell'anteprima: posizione su desktop e su telefono, riga di codice che li fa comparire
function pezzi(telefono: boolean): { id: string; riga: number; d: Box; m: Box; contenuto: ReactNode; stile?: string }[] {
  return [
    {
      id: "logo",
      riga: 1,
      d: [12, 9, 60, 12],
      m: [10, 9, 60, 12],
      contenuto: <span className="font-display text-[10px] leading-3 font-bold tracking-[0.06em] text-(--ink-950)">STUDIO</span>,
    },
    {
      id: "titolo",
      riga: 2,
      d: [12, 34, 118, 40],
      m: [10, 32, 126, 38],
      contenuto: <p className="font-display text-[15px] leading-[1.05] font-bold text-(--ink-950) uppercase">Siti che vendono</p>,
    },
    {
      id: "sotto",
      riga: 2,
      d: [12, 76, 118, 22],
      m: [10, 70, 126, 22],
      contenuto: <p className="text-[7.5px] leading-[1.35] text-(--paper-600)">Design e codice su misura per la tua attività.</p>,
    },
    { id: "foto", riga: 3, d: [138, 32, 102, 72], m: [10, 94, 126, 62], contenuto: <Montagna />, stile: "overflow-hidden rounded-lg" },
    ...SERVIZI.map((s, i) => ({
      id: `card${i}`,
      riga: 5 + i,
      d: [12 + i * 78, 118, 72, 62] as Box,
      m: [10, 164 + i * 34, 126, 28] as Box,
      stile: "rounded-lg border border-(--paper-300) bg-(--paper-50)",
      contenuto: (
        <div className={`flex h-full p-2 transition-all duration-700 ${telefono ? "items-center gap-2" : "flex-col gap-1.5"}`}>
          <span className="grid size-5 shrink-0 place-items-center rounded-md bg-(--violet-600)">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d={s.icona} />
            </svg>
          </span>
          <span className="min-w-0">
            <b className="block text-[8px] leading-tight text-(--ink-950)">{s.titolo}</b>
            {!telefono && <i className="mt-1 block h-[3px] w-10 rounded-full bg-(--paper-300)" />}
          </span>
        </div>
      ),
    })),
    {
      id: "bottone",
      riga: 9,
      d: [12, 194, 84, 22],
      m: [10, 268, 126, 22],
      stile: "grid place-items-center rounded-full bg-(--ink-950)",
      contenuto: <span className="text-[8px] font-semibold text-white">Contattami →</span>,
    },
  ];
}

const CORNICE = {
  d: { left: 292, top: 70, width: 252, height: 290, borderRadius: 12 },
  m: { left: 345, top: 40, width: 146, height: 336, borderRadius: 24 },
};

export default function CodeAnimation() {
  const { ref, t: tempo } = useLoopTime(TOTAL);
  // Con animazioni ridotte resta ferma sulla pagina finita
  const t = useReducedMotion() ? SCRITTO + 300 : tempo;
  const scritti = Math.max(0, Math.floor((t - INIZIO) / CHAR_MS));
  const righeFinite = FINE_RIGA.filter((f) => scritti >= f).length;
  const telefono = t >= TELEFONO && t < SPARISCE;
  const visibile = t > 150 && t < SPARISCE;
  const righe = PARTI.map((riga) => riga.map(({ tipo, s, da }) => [tipo, s.slice(0, Math.max(0, scritti - da))] as const));
  const rigaAttiva = Math.min(righeFinite, CODICE.length - 1);

  return (
    <div ref={ref}>
      <Palco larghezza={560} altezza={400}>
        <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: visibile ? 1 : 0 }}>
          {/* Editor */}
          <div className="absolute top-[40px] left-[16px] h-[330px] w-[262px] overflow-hidden rounded-xl border border-(--ink-700) bg-(--ink-950) shadow-[0_20px_50px_-20px_rgb(11_11_16/0.6)]">
            <div className="flex h-7 items-center gap-1.5 border-b border-(--ink-700) px-3">
              {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                <i key={c} className="size-2 rounded-full" style={{ background: c }} />
              ))}
              <span className="ml-3 font-mono text-[10px] text-(--ink-400)">Home.tsx</span>
            </div>
            <pre className="px-1 pt-3 font-mono text-[10.5px] leading-[21px]">
              {righe.map((parti, i) => {
                const vuota = parti.every(([, s]) => s === "");
                return (
                  <div key={i} className={`rounded px-2 ${i === rigaAttiva && t < SCRITTO + 200 ? "bg-white/6" : ""}`}>
                    {parti.map(([tipo, s], j) => (
                      <span key={j} style={{ color: COLORI[tipo] }}>
                        {s}
                      </span>
                    ))}
                    {i === rigaAttiva && <span className="animate-pulse text-(--violet-400)">▍</span>}
                    {vuota && i !== rigaAttiva && " "}
                  </div>
                );
              })}
            </pre>
          </div>

          {/* Interruttore desktop / telefono */}
          <div className="absolute top-[8px] left-[368px] flex h-6 w-[100px] items-center rounded-full border border-line bg-surface p-0.5">
            <span
              className="absolute top-0.5 h-5 w-12 rounded-full bg-fg transition-[left] duration-500"
              style={{ left: telefono ? 50 : 2 }}
            />
            <IconaSchermo attiva={!telefono} />
            <IconaTelefono attiva={telefono} />
          </div>

          {/* Anteprima del sito che si monta e poi diventa responsive */}
          <div
            className="absolute overflow-hidden border border-line bg-white shadow-[0_24px_50px_-24px_rgb(11_11_16/0.35)] transition-all duration-900 ease-[cubic-bezier(0.65,0,0.35,1)]"
            style={telefono ? CORNICE.m : CORNICE.d}
          >
            <div className="relative flex h-[26px] items-center border-b border-(--paper-300) px-2.5">
              <div className="flex gap-1 transition-opacity duration-300" style={{ opacity: telefono ? 0 : 1 }}>
                {[0, 1, 2].map((i) => (
                  <i key={i} className="size-1.5 rounded-full bg-(--paper-300)" />
                ))}
              </div>
              <div
                className="absolute top-[6px] left-1/2 flex h-3.5 -translate-x-1/2 items-center justify-center overflow-hidden rounded-full text-[7px] whitespace-nowrap text-(--paper-600) transition-all duration-900"
                style={{ width: telefono ? 44 : 120, background: telefono ? "var(--ink-950)" : "var(--paper-50)" }}
              >
                {!telefono && "studio.it"}
              </div>
            </div>
            <div className="relative">
              {pezzi(telefono).map((p) => {
                const [x, y, w, h] = telefono ? p.m : p.d;
                const on = righeFinite > p.riga;
                return (
                  <div
                    key={p.id}
                    className={`absolute transition-all duration-900 ease-[cubic-bezier(0.65,0,0.35,1)] ${p.stile ?? ""}`}
                    style={{ left: x, top: y, width: w, height: h, opacity: on ? 1 : 0, scale: on ? 1 : 0.85 }}
                  >
                    {p.contenuto}
                  </div>
                );
              })}
              {/* Menu: link in fila su desktop, icona hamburger su telefono */}
              <div
                className="absolute flex items-center justify-end transition-opacity duration-500"
                style={{ left: telefono ? 112 : 130, top: telefono ? 9 : 10, width: telefono ? 24 : 110, opacity: righeFinite > 1 ? 1 : 0 }}
              >
                {telefono ? (
                  <span className="flex flex-col gap-[3px]">
                    {[0, 1, 2].map((i) => (
                      <i key={i} className="block h-[2px] w-3.5 rounded-full bg-(--ink-950)" />
                    ))}
                  </span>
                ) : (
                  <span className="flex gap-2.5 text-[7.5px] whitespace-nowrap text-(--paper-600)">
                    <span>Lavori</span>
                    <span>Chi sono</span>
                    <span>Contatti</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Palco>
    </div>
  );
}

// Foto segnaposto disegnata: cielo al tramonto, sole e montagne
function Montagna() {
  return (
    <svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" className="size-full">
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b7cf6" />
          <stop offset="1" stopColor="#f6b8a0" />
        </linearGradient>
      </defs>
      <rect width="120" height="80" fill="url(#cielo)" />
      <circle cx="84" cy="30" r="10" fill="#ffe3c2" />
      <path d="M0 62 L28 34 L44 48 L62 26 L86 52 L104 40 L120 54 V80 H0Z" fill="#5b4bd6" />
      <path d="M0 70 L22 54 L40 64 L66 46 L92 66 L120 58 V80 H0Z" fill="#2a2a35" />
    </svg>
  );
}

function IconaSchermo({ attiva }: { attiva: boolean }) {
  return (
    <span className={`relative z-10 grid w-12 place-items-center transition-colors duration-500 ${attiva ? "text-surface" : "text-fg-muted"}`}>
      <svg width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="1" y="1" width="12" height="8" rx="1.5" />
        <path d="M5 11h4" />
      </svg>
    </span>
  );
}

function IconaTelefono({ attiva }: { attiva: boolean }) {
  return (
    <span className={`relative z-10 grid w-12 place-items-center transition-colors duration-500 ${attiva ? "text-surface" : "text-fg-muted"}`}>
      <svg width="9" height="13" viewBox="0 0 9 13" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="1" y="1" width="7" height="11" rx="1.5" />
      </svg>
    </span>
  );
}
