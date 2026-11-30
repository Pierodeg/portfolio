"use client";

import { useReducedMotion } from "motion/react";
import Palco from "./Palco";
import { useLoopTime } from "./useLoopTime";

type Box = [number, number, number, number];
type Punto = { t: number; x: number; y: number };
type Base = { id: string; agente: number; log: string };
type Azione = Base &
  (
    | { tipo: "box"; box: Box; da: number; a: number }
    | { tipo: "testo"; testo: string; x: number; y: number; cw: number; da: number; a: number }
    | { tipo: "foto"; slot: Box; tinta: string; presa: number; rilascio: number }
    | { tipo: "clic"; x: number; y: number; t: number }
  );

const AGENTI = [
  { ruolo: "Struttura", colore: "#7c6cf0" },
  { ruolo: "Titoli", colore: "#ef6a5e" },
  { ruolo: "Foto", colore: "#1fae9c" },
  { ruolo: "Galleria", colore: "#e0982a" },
  { ruolo: "Menu", colore: "#3a86ff" },
  { ruolo: "Contenuti", colore: "#d6489b" },
  { ruolo: "Stile", colore: "#2f9e44" },
  { ruolo: "Test", colore: "#2a2a35" },
].map((a, i) => ({ ...a, nome: `Agente ${i + 1}` }));

// A ogni giro gli agenti costruiscono una pagina diversa
const VARIANTI = [
  {
    comando: "Crea la home di un ristorante",
    logo: "SOLE",
    menu: "Menù   Orari   Contatti",
    titolo: "Trattoria Sole",
    sotto: "Cucina di casa, ogni giorno",
    bottone: "Prenota",
    card: ["Pizze", "Primi", "Dolci"],
    piede: "Trattoria Sole · Via Roma, Napoli",
    chiaro: "#fff1e6",
    tinte: ["#f4a261, #e76f51", "#e9c46a, #f4a261", "#2a9d8f, #8ab17d", "#e76f51, #9c4f2e"],
  },
  {
    comando: "Crea il sito di una palestra",
    logo: "FORZA",
    menu: "Corsi   Orari   Prezzi",
    titolo: "Forza Club",
    sotto: "Allenati con chi ti segue",
    bottone: "Iscriviti",
    card: ["Corsi", "Sala pesi", "Personal"],
    piede: "Forza Club · Aperti tutti i giorni",
    chiaro: "#e8f0ff",
    tinte: ["#3a86ff, #4361ee", "#4cc9f0, #4361ee", "#7209b7, #3a0ca3", "#f72585, #7209b7"],
  },
  {
    comando: "Crea la pagina di un fotografo",
    logo: "LUCE",
    menu: "Lavori   Studio   Contatti",
    titolo: "Luce Studio",
    sotto: "Ritratti, eventi e matrimoni",
    bottone: "Contattami",
    card: ["Ritratti", "Eventi", "Matrimoni"],
    piede: "Luce Studio · Ritratti ed eventi",
    chiaro: "#f1edff",
    tinte: ["#8b7cf6, #5b4bd6", "#cdb4db, #8b7cf6", "#ffafcc, #cdb4db", "#5b4bd6, #2a2a35"],
  },
];

const CMD_INIZIO = 300;
const CMD_MS = 38;
const INVIO = 1600;
const AVVIO = 1800;
const FINE_AGENTI = 6900;
const PRONTA = 7100;
const SPARISCE = 10000;
const TOTAL = 10600;
// Il comando del primo giro appena finito di scrivere: poco prima di Invia
const SCRITTO = CMD_INIZIO + VARIANTI[0].comando.length * CMD_MS + 50;

const NAV: Box = [32, 96, 336, 22];
const HERO: Box = [32, 124, 336, 96];
const FOTO_HERO: Box = [214, 132, 146, 80];
const BOTTONE: Box = [44, 188, 70, 20];
const CARD = [0, 1, 2].map((i): Box => [32 + i * 116, 228, 104, 106]);
const PIEDE: Box = [32, 342, 336, 34];
const GENERA = { x: 446, y: 352 };

function costruisci(v: (typeof VARIANTI)[number]) {
  const azioni: Azione[] = [
    { id: "nav", agente: 0, tipo: "box", box: NAV, da: 2000, a: 2350, log: "disegno la navbar" },
    { id: "hero", agente: 0, tipo: "box", box: HERO, da: 2400, a: 2800, log: "disegno la sezione principale" },
    ...CARD.map((box, i): Azione => ({ id: `card${i}`, agente: 0, tipo: "box", box, da: 2850 + i * 330, a: 3130 + i * 330, log: "aggiungo una card" })),
    { id: "piede", agente: 0, tipo: "box", box: PIEDE, da: 3900, a: 4250, log: "disegno il footer" },

    { id: "titolo", agente: 1, tipo: "testo", testo: v.titolo, x: 44, y: 145, cw: 10.4, da: 2900, a: 3600, log: "scrivo il titolo" },
    { id: "sotto", agente: 1, tipo: "testo", testo: v.sotto, x: 44, y: 170, cw: 5.6, da: 3700, a: 4300, log: "scrivo il sottotitolo" },

    { id: "fotoHero", agente: 2, tipo: "foto", slot: FOTO_HERO, tinta: v.tinte[0], presa: 2650, rilascio: 3250, log: "genero la foto principale" },

    ...CARD.map((c, i): Azione => ({
      id: `foto${i}`,
      agente: 3,
      tipo: "foto",
      slot: [c[0] + 6, 234, 92, 50],
      tinta: v.tinte[i + 1],
      presa: 3650 + i * 600,
      rilascio: 4000 + i * 600,
      log: "genero una foto della galleria",
    })),

    { id: "logo", agente: 4, tipo: "testo", testo: v.logo, x: 44, y: 108, cw: 7.5, da: 2450, a: 2800, log: "scrivo il logo" },
    { id: "menu", agente: 4, tipo: "testo", testo: v.menu, x: 236, y: 108, cw: 4.6, da: 2950, a: 3700, log: "aggiungo i link del menu" },

    ...v.card.map((testo, i): Azione => ({ id: `label${i}`, agente: 5, tipo: "testo", testo, x: CARD[i][0] + 8, y: 298, cw: 6.4, da: 3300 + i * 420, a: 3600 + i * 420, log: `scrivo «${testo}»` })),
    { id: "piedeTesto", agente: 5, tipo: "testo", testo: v.piede, x: 44, y: 360, cw: 4.8, da: 4700, a: 5300, log: "scrivo il footer" },

    { id: "bottone", agente: 6, tipo: "box", box: BOTTONE, da: 4400, a: 4700, log: "aggiungo il bottone" },
    { id: "coloreHero", agente: 6, tipo: "clic", x: 160, y: 205, t: 5000, log: "coloro la sezione principale" },
    { id: "colorePiede", agente: 6, tipo: "clic", x: 300, y: 356, t: 5500, log: "coloro il footer" },

    { id: "testNav", agente: 7, tipo: "clic", x: 362, y: 104, t: 5600, log: "controllo la navbar" },
    { id: "testHero", agente: 7, tipo: "clic", x: 362, y: 132, t: 5900, log: "controllo i testi" },
    { id: "testCard", agente: 7, tipo: "clic", x: 362, y: 236, t: 6200, log: "controllo le card" },
    { id: "testPiede", agente: 7, tipo: "clic", x: 362, y: 350, t: 6500, log: "controllo il footer" },
  ];

  const percorsi = AGENTI.map((_, ag) => {
    const partenza = { x: 48 + ag * 62, y: 66 };
    const p: Punto[] = [{ t: AVVIO, ...partenza }];
    for (const az of azioni.filter((a) => a.agente === ag)) {
      if (az.tipo === "box") p.push({ t: az.da, x: az.box[0], y: az.box[1] }, { t: az.a, x: az.box[0] + az.box[2], y: az.box[1] + az.box[3] });
      if (az.tipo === "testo") p.push({ t: az.da, x: az.x, y: az.y }, { t: az.a, x: az.x + az.testo.length * az.cw, y: az.y });
      if (az.tipo === "foto") p.push({ t: az.presa, ...GENERA }, { t: az.rilascio, x: az.slot[0] + az.slot[2] / 2, y: az.slot[1] + az.slot[3] / 2 });
      if (az.tipo === "clic") p.push({ t: az.t - 60, x: az.x, y: az.y }, { t: az.t + 200, x: az.x, y: az.y });
    }
    p.push({ t: FINE_AGENTI, x: partenza.x + 30, y: 430 });
    return p;
  });

  const inizio = (az: Azione) => (az.tipo === "foto" ? az.presa - 300 : az.tipo === "clic" ? az.t - 200 : az.da);
  const log = [
    { t: INVIO, ag: -1, testo: "Divido il lavoro in otto agenti" },
    ...azioni.map((az) => ({ t: inizio(az), ag: az.agente, testo: az.log })),
    { t: PRONTA, ag: -1, testo: "Pagina pronta ✓" },
  ].sort((a, b) => a.t - b.t);

  return { azioni, percorsi, log };
}
const PIANI = VARIANTI.map(costruisci);

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const clamp = (k: number) => Math.min(1, Math.max(0, k));

function posizione(p: Punto[], t: number) {
  if (t <= p[0].t) return p[0];
  for (let i = 1; i < p.length; i++) {
    if (t < p[i].t) {
      const a = p[i - 1];
      const b = p[i];
      const k = ease((t - a.t) / (b.t - a.t));
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
  }
  return p[p.length - 1];
}

const STILE_TESTO: Record<string, string> = {
  titolo: "font-display text-[17px] font-bold uppercase",
  sotto: "text-[10.5px] text-(--paper-600)",
  logo: "font-display text-[11px] font-bold tracking-[0.08em]",
  menu: "text-[8.5px] whitespace-pre text-(--paper-600)",
  piedeTesto: "text-[8.5px]",
};

/** ombra: alone sotto la finestra del browser (di default sì); comandoScritto: il primo giro parte con il comando già scritto */
export default function AiAnimation({ ombra = true, comandoScritto = false }: { ombra?: boolean; comandoScritto?: boolean }) {
  const { ref, t: tempo, giro } = useLoopTime(TOTAL, comandoScritto ? SCRITTO : undefined);
  // Con animazioni ridotte resta ferma sulla pagina finita
  const t = useReducedMotion() ? PRONTA + 100 : tempo;
  const v = VARIANTI[giro % VARIANTI.length];
  const { azioni, percorsi, log } = PIANI[giro % PIANI.length];
  const fatto = (id: string) => {
    const az = azioni.find((a) => a.id === id);
    if (!az) return false;
    return t >= (az.tipo === "clic" ? az.t : az.tipo === "foto" ? az.rilascio : az.a);
  };
  const comando = v.comando.slice(0, Math.max(0, Math.floor((t - CMD_INIZIO) / CMD_MS)));
  const visibile = t > 150 && t < SPARISCE;
  const righeLog = log.filter((r) => r.t <= t).slice(-6);
  const piedeScuro = fatto("colorePiede");

  return (
    <div ref={ref}>
      <Palco larghezza={560} altezza={400}>
        <div data-ingresso className="absolute inset-0 transition-opacity duration-500 in-data-[comparsa=1]:transition-none" style={{ opacity: visibile ? 1 : 0 }}>
          {/* Finestra del browser */}
          <div
            className={`absolute top-[8px] left-[8px] h-[384px] w-[544px] rounded-[14px] border border-line bg-surface ${ombra ? "shadow-[0_24px_50px_-28px_rgb(11_11_16/0.4)]" : ""}`}
          >
            <div className="flex h-7 items-center gap-1.5 border-b border-line px-3">
              {[0, 1, 2].map((i) => (
                <i key={i} className="size-2 rounded-full bg-(--paper-300)" />
              ))}
            </div>
          </div>

          {/* Comando per gli agenti */}
          <div className="absolute top-[44px] left-[20px] flex h-8 w-[520px] items-center gap-2 rounded-lg border border-line bg-white px-3 text-[12px]">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="var(--violet-600)" className="shrink-0">
              <path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z" />
            </svg>
            <span className="text-(--ink-950)">{comando}</span>
            {t < INVIO && <span className="-ml-1.5 animate-pulse text-(--violet-600)">|</span>}
            <span
              className="ml-auto rounded-md px-2.5 py-1 text-[10px] font-semibold text-white transition-colors duration-200"
              style={{ background: t > INVIO && t < INVIO + 250 ? "var(--violet-400)" : "var(--ink-950)" }}
            >
              Invia
            </span>
          </div>

          {/* Pagina costruita dagli agenti */}
          <div className="absolute top-[88px] left-[20px] h-[296px] w-[360px] rounded-lg border border-line bg-white" />
          {azioni.map((az) => {
            if (az.tipo === "box") {
              const k = ease(clamp((t - az.da) / (az.a - az.da)));
              if (k <= 0) return null;
              const finito = k >= 1;
              const [x, y, w, h] = az.box;
              const colore = AGENTI[az.agente].colore;
              let sfondo = "var(--paper-50)";
              if (az.id === "hero") sfondo = fatto("coloreHero") ? v.chiaro : "#fff";
              if (az.id === "piede" && piedeScuro) sfondo = "var(--ink-950)";
              if (az.id === "bottone") sfondo = `linear-gradient(135deg, ${v.tinte[0]})`;
              return (
                <div
                  key={az.id}
                  className="absolute grid place-items-center overflow-hidden transition-[background,border-color] duration-500"
                  style={{
                    left: x,
                    top: y,
                    width: w * k,
                    height: h * k,
                    border: finito ? (az.id === "bottone" ? "none" : "1px solid var(--paper-300)") : `1.5px dashed ${colore}`,
                    background: finito ? sfondo : `${colore}14`,
                    borderRadius: az.id === "bottone" ? 999 : az.id === "nav" ? 6 : 8,
                  }}
                >
                  {az.id === "bottone" && finito && <span className="text-[9px] font-semibold whitespace-nowrap text-white">{v.bottone}</span>}
                  {az.id.startsWith("card") && finito && fatto(`label${az.id.slice(4)}`) && (
                    <i className="absolute bottom-[12px] left-[8px] h-[3px] w-14 rounded-full bg-(--paper-300)" />
                  )}
                </div>
              );
            }
            if (az.tipo === "testo") {
              const n = Math.floor(clamp((t - az.da) / (az.a - az.da)) * az.testo.length);
              if (n <= 0) return null;
              const colore = az.id === "piedeTesto" && piedeScuro ? "#fff" : "var(--ink-950)";
              return (
                <span
                  key={az.id}
                  className={`absolute leading-none whitespace-nowrap transition-colors duration-500 ${STILE_TESTO[az.id] ?? "text-[11px] font-semibold"}`}
                  style={{ left: az.x, top: az.y - 8, color: az.id === "sotto" || az.id === "menu" ? undefined : colore }}
                >
                  {az.testo.slice(0, n)}
                  {t < az.a && <i className="ml-px inline-block h-[1em] w-[1.5px] align-[-0.1em]" style={{ background: AGENTI[az.agente].colore }} />}
                </span>
              );
            }
            if (az.tipo === "clic") {
              // Onda del clic; gli agenti di test lasciano una spunta
              const k = clamp((t - az.t) / 500);
              const test = az.agente === 7;
              return (
                <div key={az.id}>
                  {k > 0 && k < 1 && (
                    <span
                      className="absolute rounded-full border-2"
                      style={{ left: az.x - 14 * k - 2, top: az.y - 14 * k - 2, width: 28 * k + 4, height: 28 * k + 4, borderColor: AGENTI[az.agente].colore, opacity: 1 - k }}
                    />
                  )}
                  {test && t >= az.t && (
                    <span className="absolute grid size-3.5 place-items-center rounded-full bg-[#2f9e44] text-[8px] leading-none font-bold text-white" style={{ left: az.x - 7, top: az.y - 7 }}>
                      ✓
                    </span>
                  )}
                </div>
              );
            }
            const [x, y, w, h] = az.slot;
            const posata = t >= az.rilascio;
            const inMano = t >= az.presa - 300 && !posata;
            const c = posizione(percorsi[az.agente], t);
            return (
              <div key={az.id}>
                {inMano && (
                  <div
                    className="absolute h-9 w-14 rounded-md shadow-[0_10px_20px_-8px_rgb(11_11_16/0.5)]"
                    style={{
                      left: (t < az.presa ? GENERA.x : c.x) - 28,
                      top: (t < az.presa ? GENERA.y : c.y) - 18,
                      background: `linear-gradient(135deg, ${az.tinta})`,
                      rotate: t < az.presa ? "0deg" : "-4deg",
                      opacity: t < az.presa ? clamp((t - az.presa + 300) / 300) : 1,
                    }}
                  />
                )}
                <div
                  className="absolute rounded-md transition-all duration-300 ease-out"
                  style={{
                    left: x,
                    top: y,
                    width: w,
                    height: h,
                    background: `radial-gradient(circle at 75% 30%, #fff8 0 8%, transparent 9%), linear-gradient(135deg, ${az.tinta})`,
                    opacity: posata ? 1 : 0,
                    scale: posata ? 1 : 0.6,
                  }}
                />
              </div>
            );
          })}

          {/* Registro delle attività */}
          <div className="absolute top-[88px] left-[392px] h-[296px] w-[148px] overflow-hidden rounded-lg bg-(--ink-950) text-[9.5px] leading-tight">
            <p className="border-b border-(--ink-700) px-2.5 py-1.5 font-mono text-[9px] tracking-[0.08em] text-(--ink-400) uppercase">Attività</p>
            {righeLog.map((r, i) => (
              <div
                key={`${r.t}-${r.testo}`}
                className="absolute right-2 left-2.5 transition-opacity duration-300"
                style={{ top: 30 + i * 32, opacity: 0.45 + (i / Math.max(1, righeLog.length - 1)) * 0.55 }}
              >
                <p className="font-semibold" style={{ color: r.ag < 0 ? "var(--ink-50)" : r.ag === 7 ? "var(--ink-400)" : AGENTI[r.ag].colore }}>
                  {r.ag < 0 ? "Orchestratore" : `${AGENTI[r.ag].nome} · ${AGENTI[r.ag].ruolo}`}
                </p>
                <p className="truncate text-(--ink-400)">{r.testo}</p>
              </div>
            ))}
          </div>

          {/* Pagina pronta */}
          <div
            className="absolute top-[210px] left-[200px] z-10 flex items-center gap-1.5 rounded-full bg-(--ink-950) px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg transition-all duration-500"
            style={{ opacity: t >= PRONTA ? 1 : 0, translate: t >= PRONTA ? "-50% 0" : "-50% 8px" }}
          >
            <span className="text-[#5be3a6]">✓</span> Pagina pronta
          </div>

          {/* Cursori degli agenti */}
          {AGENTI.map((ag, i) => {
            const p = posizione(percorsi[i], t);
            const on = t > AVVIO && t < FINE_AGENTI;
            return (
              <div key={ag.nome} className="absolute z-20 transition-opacity duration-300" style={{ left: p.x, top: p.y, opacity: on ? 1 : 0 }}>
                <svg width="14" height="16" viewBox="0 0 16 18" className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]">
                  <path d="M1 1l13 7.5-5.8 1.6L5.6 16z" fill={ag.colore} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
                <span
                  className="absolute top-[13px] left-[10px] rounded-full px-1.5 py-[2px] text-[8.5px] font-semibold whitespace-nowrap text-white"
                  style={{ background: ag.colore }}
                >
                  {ag.ruolo}
                </span>
              </div>
            );
          })}
        </div>
      </Palco>
    </div>
  );
}
