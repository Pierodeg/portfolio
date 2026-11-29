export type Progetto = {
  /** Parte dell'indirizzo: /progetti/slug */
  slug: string;
  titolo: string;
  /** Frase breve mostrata nella card */
  descrizione: string;
  /** Testo della pagina di dettaglio */
  dettaglio: string;
  /** Sopra il titolo, es. "Sito web" · "2025" */
  tipo?: string;
  anno?: string;
  /** Caso studio nella pagina di dettaglio: ogni voce compare solo se c'è */
  ruolo?: string;
  cosaServiva?: string;
  cosaHoFatto?: string[];
  risultato?: string;
  tecnologie: string[];
  sito?: string;
  github?: string;
  /** App interna: niente link, nella finestra compare "App interna" al posto dell'indirizzo */
  interno?: boolean;
  /** Cattura a pagina intera in public/progetti/, scorre dentro la finestra del browser */
  cattura?: { src: string; larghezza: number; altezza: number };
  /** Registrazione dello schermo per il nastro, es. "/progetti/nome-progetto/video.mp4" (MP4, 16:10, muto) */
  video?: string;
  /** Foto in public/progetti/, es. "/progetti/nome-progetto/1.jpg". La prima fa da copertina */
  immagini: string[];
};

// Un blocco per progetto: compare nel nastro, nella griglia e nella sua pagina
export const progetti: Progetto[] = [
  {
    slug: "ruchia",
    titolo: "Ruchia Design",
    descrizione: "Portfolio e negozio online per un'illustratrice: lavori su misura e prodotti da acquistare.",
    dettaglio:
      "Il sito di un'illustratrice e artigiana: mostra i lavori su misura, vende i prodotti online e si aggiorna da un pannello, senza toccare il codice.",
    tipo: "Sito web e shop",
    anno: "2026",
    ruolo: "Progettazione e sviluppo",
    cosaServiva: "Un sito che raccontasse i lavori su misura e permettesse di vendere online, aggiornabile in autonomia.",
    cosaHoFatto: [
      "Ho portato il sito da pagine statiche a Next.js e TypeScript.",
      "Ho creato lo shop: carrello, ordini ed email automatiche.",
      "Ho costruito l'area admin per lavori, prodotti, foto e richieste dei clienti.",
      "Ho curato privacy e vendita: recensioni, recesso online e newsletter con consenso.",
    ],
    tecnologie: ["Next.js", "TypeScript", "Firebase", "GSAP"],
    sito: "https://ruchia-22085.web.app",
    cattura: { src: "/progetti/ruchia/cattura.webp", larghezza: 1440, altezza: 7743 },
    immagini: ["/progetti/ruchia/copertina.webp"],
  },
  {
    slug: "lule",
    titolo: "LULÈ",
    descrizione: "Insegne al neon su misura: il cliente disegna la sua e la vede accesa prima di ordinarla.",
    dettaglio:
      "Il sito di un artigiano che crea insegne al neon LED su misura. Il cliente scrive la sua parola, sceglie font e colori e vede l'insegna accesa in tempo reale.",
    tipo: "Sito web",
    anno: "2026",
    ruolo: "Progettazione e sviluppo",
    cosaServiva: "Far vedere al cliente come sarà l'insegna prima del preventivo, e gestire le richieste in un unico posto.",
    cosaHoFatto: [
      "Ho realizzato un generatore di neon dal vivo: testo, font, colori e anteprima accesa.",
      "Ho aggiunto una bozza fotografica creata con l'IA (Gemini): l'insegna appare sulla foto della parete del cliente, oppure nasce dal suo logo.",
      "Ho fatto la chat tra cliente e artigiano e l'area admin per preventivi, lavori e offerte.",
      "Ho reso il sito disponibile in più lingue.",
    ],
    tecnologie: ["React", "Vite", "Firebase", "Gemini"],
    sito: "https://lule-art-8827e.web.app",
    cattura: { src: "/progetti/lule/cattura.webp", larghezza: 1440, altezza: 5748 },
    immagini: ["/progetti/lule/copertina.webp"],
  },
  {
    slug: "fantasannio",
    titolo: "FantaSannio",
    descrizione: "Il sito dei campionati di fantacalcio a premi: iscrizioni, regolamento e premi.",
    dettaglio:
      "Chi gioca si registra e iscrive la squadra; l'organizzazione gestisce iscrizioni, pagamenti e contenuti da un'area admin.",
    tipo: "Sito web",
    anno: "2026",
    ruolo: "Progettazione e sviluppo",
    cosaServiva: "Un unico sito per presentare i campionati e raccogliere le iscrizioni in modo ordinato.",
    cosaHoFatto: [
      "Ho fatto la registrazione con email o Google e un'area personale per ogni giocatore.",
      "Ho costruito l'iscrizione ai campionati: una squadra per persona, con i passaggi mancanti sempre visibili.",
      "Ho creato l'area admin per iscrizioni, pagamenti, contenuti e foto.",
      "Ho scritto test automatici sulle regole di sicurezza del database.",
    ],
    tecnologie: ["React", "TypeScript", "Vite", "Firebase"],
    sito: "https://fantasannio.it",
    cattura: { src: "/progetti/fantasannio/cattura.webp", larghezza: 1440, altezza: 3959 },
    immagini: ["/progetti/fantasannio/copertina.webp"],
  },
];

export const trovaProgetto = (slug: string) => progetti.find((p) => p.slug === slug);
