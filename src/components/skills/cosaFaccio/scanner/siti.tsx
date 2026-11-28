import type { ReactNode } from "react";

// Mini siti inventati: ogni card è una pagina vera in scala (misure in cqw, 1cqw = 1% della card)
export type Sito = { id: string; dominio: string; file: string; righe: number; codice: string; carta: ReactNode };

const menu = "font-medium text-[1.32cqw] tracking-[0.14em] uppercase";

function Testata({ logo, voci, attiva }: { logo: string; voci: string[]; attiva?: number }) {
  return (
    <div className="absolute inset-x-[4.4cqw] top-[4cqw] flex items-center justify-between">
      <span className="font-display text-[3.6cqw] leading-none font-bold tracking-[0.04em] uppercase">{logo}</span>
      <span className={`flex gap-[3.4cqw] opacity-85 ${menu}`}>
        {voci.map((v, i) => (
          <span key={v} className={i === attiva ? "-mx-[1.6cqw] -my-[0.7cqw] rounded-full border border-current px-[1.6cqw] py-[0.7cqw]" : ""}>
            {v}
          </span>
        ))}
      </span>
    </div>
  );
}

const studio = (
  <div className="absolute inset-0 bg-[#15151c] text-[#f3f2ee]">
    <Testata logo="Studio" voci={["Lavori", "Servizi", "Contatti"]} />
    <div className="absolute top-[24%] left-[4.4cqw] w-[44cqw]">
      <p className="font-mono text-[1.5cqw] tracking-[0.12em] text-[#a99cff] uppercase">{"// web design"}</p>
      <p className="mt-[1.6cqw] font-display text-[7.6cqw] leading-[0.95] font-bold uppercase">
        Siti che
        <br />
        vendono.
      </p>
      <p className="mt-[2cqw] text-[1.9cqw] leading-snug text-[#a3a2ad]">Design e codice su misura per la tua attività.</p>
      <span className="mt-[3cqw] inline-block rounded-full bg-[#8b7cf6] px-[2.6cqw] py-[1.1cqw] text-[1.8cqw] font-semibold text-[#0b0b10]">
        Contattami →
      </span>
    </div>
    <div className="absolute top-[22%] right-[4.4cqw] h-[64%] w-[40cqw] overflow-hidden rounded-[2cqw] bg-[linear-gradient(#8b7cf6,#f6b8a0)]">
      <span className="absolute top-[18%] right-[22%] size-[8cqw] rounded-full bg-[#ffe3c2]" />
      <span className="absolute inset-x-0 bottom-0 h-[62%] bg-[#5b4bd6] [clip-path:polygon(0_45%,24%_8%,40%_32%,58%_0,80%_38%,100%_18%,100%_100%,0_100%)]" />
      <span className="absolute inset-x-0 bottom-0 h-[40%] bg-[#2a2a35] [clip-path:polygon(0_40%,20%_10%,38%_34%,64%_0,90%_42%,100%_28%,100%_100%,0_100%)]" />
    </div>
  </div>
);

const trattoria = (
  <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_20%_110%,#ff6a1f_0,#ff9a4a_35%,#f7c79a_62%,#efd9c4_100%)] text-[#2a1406]">
    <Testata logo="Sole" voci={["Menù", "Orari", "Prenota"]} attiva={2} />
    <div className="absolute top-[26%] left-[4.4cqw]">
      <p className="font-display text-[8cqw] leading-[0.92] font-bold uppercase">
        Trattoria
        <br />
        Sole
      </p>
      <p className="mt-[1.6cqw] font-mono text-[1.6cqw] tracking-[0.1em] uppercase opacity-75">Cucina di casa · dal 1987</p>
    </div>
    <ul className="absolute top-[30%] right-[4.4cqw] w-[34cqw] text-[2cqw]">
      {[
        ["Pizze", "da € 7"],
        ["Primi", "da € 10"],
        ["Secondi", "da € 14"],
        ["Dolci", "da € 5"],
      ].map(([a, b]) => (
        <li key={a} className="flex justify-between border-t border-[rgb(42_20_6/0.25)] py-[1.3cqw]">
          <span>{a}</span>
          <span className="opacity-70">{b}</span>
        </li>
      ))}
    </ul>
    <span className="absolute bottom-[7%] left-[4.4cqw] rounded-full bg-[#2a1406] px-[2.6cqw] py-[1.2cqw] text-[1.8cqw] text-[#f7e6d6]">
      Prenota un tavolo
    </span>
  </div>
);

const fit = (
  <div className="absolute inset-0 bg-[#e9ecf1] text-[#121a2a]">
    <Testata logo="Fit·Plan" voci={["Oggi", "Piano", "Profilo"]} attiva={1} />
    <p className="absolute top-[21%] left-[4.4cqw] font-display text-[4.8cqw] leading-none font-bold uppercase">Allenamento di oggi</p>
    <div className="absolute top-[36%] left-[4.4cqw] grid w-[46cqw] grid-cols-3 gap-[1.6cqw]">
      {[
        ["45′", "durata"],
        ["6", "esercizi"],
        ["320", "kcal"],
      ].map(([n, l]) => (
        <div key={l} className="rounded-[1.4cqw] bg-white px-[1.8cqw] py-[1.6cqw]">
          <p className="font-display text-[5cqw] leading-none font-bold">{n}</p>
          <p className="mt-[0.8cqw] text-[1.6cqw] text-[#6a7891]">{l}</p>
        </div>
      ))}
    </div>
    <div className="absolute top-[36%] right-[4.4cqw] w-[36cqw] space-y-[2cqw] text-[1.7cqw]">
      {[
        ["Squat", 80],
        ["Panca piana", 60],
        ["Stacco", 45],
        ["Trazioni", 70],
      ].map(([a, v]) => (
        <div key={a}>
          <p className="flex justify-between">
            <span>{a}</span>
            <span className="text-[#6a7891]">{v}%</span>
          </p>
          <span className="mt-[0.8cqw] block h-[0.9cqw] rounded-full bg-white">
            <span className="block h-full rounded-full bg-[#5b4bd6]" style={{ width: `${v}%` }} />
          </span>
        </div>
      ))}
    </div>
    <span className="absolute bottom-[7%] left-[4.4cqw] rounded-full bg-[#121a2a] px-[2.6cqw] py-[1.2cqw] text-[1.8cqw] text-white">Inizia ora</span>
  </div>
);

const bottega = (
  <div className="absolute inset-0 bg-[#f4efe6] text-[#1f1a14]">
    <Testata logo="Bottega" voci={["Novità", "Shop", "Carrello (2)"]} attiva={1} />
    <p className="absolute top-[19%] left-[4.4cqw] font-mono text-[1.5cqw] tracking-[0.12em] uppercase opacity-70">Ceramiche fatte a mano</p>
    <div className="absolute inset-x-[4.4cqw] top-[27%] grid grid-cols-3 gap-[2.4cqw]">
      {[
        ["Vaso Duna", "€ 48", "linear-gradient(160deg,#e08a5a,#b2502c)", "34% 34% 14% 14% / 40% 40% 10% 10%"],
        ["Ciotola Salvia", "€ 32", "linear-gradient(160deg,#a9b89a,#6f8463)", "10% 10% 50% 50% / 10% 10% 70% 70%"],
        ["Brocca Notte", "€ 56", "linear-gradient(160deg,#3b3a4a,#15151c)", "40% 40% 18% 18% / 30% 30% 12% 12%"],
      ].map(([nome, prezzo, colore, forma]) => (
        <div key={nome}>
          <div className="grid aspect-[4/3.4] place-items-center rounded-[1.4cqw] bg-[#e9e1d3]">
            <span className="block h-[62%] w-[42%]" style={{ background: colore, borderRadius: forma }} />
          </div>
          <p className="mt-[1.2cqw] flex justify-between text-[1.8cqw]">
            <span>{nome}</span>
            <span className="opacity-70">{prezzo}</span>
          </p>
        </div>
      ))}
    </div>
    <span className="absolute bottom-[7%] left-[4.4cqw] rounded-full bg-[#1f1a14] px-[2.6cqw] py-[1.2cqw] text-[1.8cqw] text-[#f4efe6]">
      Vedi tutto il catalogo
    </span>
  </div>
);

const prenota = (
  <div className="absolute inset-0 bg-[#1b1630] text-[#efeaff]">
    <Testata logo="Prenota" voci={["Agenda", "Calendario", "Clienti"]} attiva={1} />
    <div className="absolute top-[22%] left-[4.4cqw] w-[44cqw]">
      <p className="font-display text-[4.6cqw] leading-none font-bold uppercase">Marzo 2026</p>
      <div className="mt-[2.4cqw] grid grid-cols-7 gap-[0.9cqw]">
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className={`grid aspect-square place-items-center rounded-[0.8cqw] text-[1.4cqw] ${
              i === 11 ? "bg-[#8b7cf6] text-[#0b0b10]" : [3, 8, 16, 22, 25].includes(i) ? "bg-[rgb(139_124_246/0.28)]" : "bg-[rgb(255_255_255/0.06)]"
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
    <ul className="absolute top-[22%] right-[4.4cqw] w-[34cqw] text-[1.8cqw]">
      <li className="mb-[1.6cqw] font-mono text-[1.4cqw] tracking-[0.12em] uppercase opacity-60">Oggi · 12 marzo</li>
      {[
        ["09:00", "Taglio · Marta"],
        ["10:30", "Colore · Luca"],
        ["15:00", "Piega · Sara"],
        ["17:30", "Barba · Davide"],
      ].map(([ora, chi]) => (
        <li key={ora} className="flex gap-[2cqw] border-t border-[rgb(255_255_255/0.15)] py-[1.3cqw]">
          <span className="font-mono text-[#a99cff]">{ora}</span>
          <span>{chi}</span>
        </li>
      ))}
    </ul>
  </div>
);

export const SITI: Sito[] = [
  {
    id: "studio",
    dominio: "studio.it",
    file: "index.html",
    righe: 186,
    carta: studio,
    codice: `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>Studio — Siti che vendono</title>
  <link rel="stylesheet" href="/stile.css" />
</head>
<body>
  <header class="testata">
    <a class="logo" href="/">Studio</a>
    <nav>
      <a href="/lavori">Lavori</a>
      <a href="/servizi">Servizi</a>
      <a href="/contatti">Contatti</a>
    </nav>
  </header>
  <main class="hero">
    <p class="kicker">// web design</p>
    <h1>Siti che vendono.</h1>
    <p>Design e codice su misura
       per la tua attività.</p>
    <a href="/contatti" class="btn">
      Contattami →
    </a>
    <figure class="illustrazione">
      <img src="/montagna.webp" alt="" />
    </figure>
  </main>
  <script src="/main.js" defer></script>
</body>
</html>`,
  },
  {
    id: "trattoria",
    dominio: "trattoriasole.it",
    file: "menu.html",
    righe: 142,
    carta: trattoria,
    codice: `<header class="testata">
  <a class="logo" href="/">Sole</a>
  <nav>
    <a href="/menu">Menù</a>
    <a href="/orari">Orari</a>
    <a href="/prenota" class="attivo">Prenota</a>
  </nav>
</header>
<section class="intro">
  <h1>Trattoria Sole</h1>
  <p>Cucina di casa · dal 1987</p>
</section>
<ul class="menu">
  <li>Pizze <span>da € 7</span></li>
  <li>Primi <span>da € 10</span></li>
  <li>Secondi <span>da € 14</span></li>
  <li>Dolci <span>da € 5</span></li>
</ul>
<form action="/prenota" method="post">
  <input type="date" name="giorno" required />
  <select name="persone">
    <option>2 persone</option>
    <option>4 persone</option>
  </select>
  <button type="submit" class="btn">
    Prenota un tavolo
  </button>
</form>
<footer>Via Roma 12 · aperto a pranzo e cena</footer>`,
  },
  {
    id: "fit",
    dominio: "app · fitplan",
    file: "Allenamento.tsx",
    righe: 231,
    carta: fit,
    codice: `import { Barra, Bottone, Dato } from "@/ui";
import { usaAllenamento } from "@/dati";

export default function Allenamento() {
  const { esercizi, durata, kcal } = usaAllenamento();
  const inizia = () => avviaTimer(esercizi);

  return (
    <Schermata titolo="Allenamento di oggi">
      <Statistiche>
        <Dato valore={durata} etichetta="durata" />
        <Dato valore={esercizi.length} etichetta="esercizi" />
        <Dato valore={kcal} etichetta="kcal" />
      </Statistiche>
      <Lista>
        {esercizi.map((e) => (
          <Barra
            key={e.id}
            nome={e.nome}
            progresso={e.fatto / e.totale}
          />
        ))}
      </Lista>
      <Bottone onPress={inizia}>Inizia ora</Bottone>
    </Schermata>
  );
}`,
  },
  {
    id: "bottega",
    dominio: "bottega.shop",
    file: "shop.html",
    righe: 198,
    carta: bottega,
    codice: `<header class="testata">
  <a class="logo" href="/">Bottega</a>
  <nav>
    <a href="/novita">Novità</a>
    <a href="/shop" class="attivo">Shop</a>
    <a href="/carrello">Carrello (2)</a>
  </nav>
</header>
<p class="kicker">Ceramiche fatte a mano</p>
<section class="griglia">
  <article class="prodotto">
    <img src="/vaso-duna.webp" alt="Vaso Duna" />
    <h3>Vaso Duna</h3>
    <data value="48">€ 48</data>
    <button data-id="duna">Aggiungi</button>
  </article>
  <article class="prodotto">
    <img src="/ciotola.webp" alt="Ciotola Salvia" />
    <h3>Ciotola Salvia</h3>
    <data value="32">€ 32</data>
    <button data-id="salvia">Aggiungi</button>
  </article>
  <article class="prodotto">
    <img src="/brocca.webp" alt="Brocca Notte" />
    <h3>Brocca Notte</h3>
    <data value="56">€ 56</data>
    <button data-id="notte">Aggiungi</button>
  </article>
</section>
<a href="/catalogo" class="btn">Vedi tutto il catalogo</a>`,
  },
  {
    id: "prenota",
    dominio: "prenota.app",
    file: "Agenda.tsx",
    righe: 164,
    carta: prenota,
    codice: `import { db } from "@/firebase";
import { Calendario, Ora, Riga } from "@/ui";

export async function caricaGiorno(giorno: string) {
  const snap = await db
    .collection("appuntamenti")
    .where("giorno", "==", giorno)
    .orderBy("ora")
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export default function Agenda({ appuntamenti }) {
  return (
    <>
      <Calendario mese="2026-03" selezionato={12} />
      <h2>Oggi · 12 marzo</h2>
      <ul>
        {appuntamenti.map((a) => (
          <Riga key={a.id}>
            <Ora>{a.ora}</Ora>
            {a.servizio} · {a.cliente}
          </Riga>
        ))}
      </ul>
    </>
  );
}`,
  },
];
