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

// Progetti di esempio: sostituiscili con i tuoi
export const progetti: Progetto[] = [
  {
    slug: "progetto-1",
    titolo: "Progetto di esempio 1",
    descrizione: "Una frase che spiega cosa fa il progetto e per chi.",
    dettaglio:
      "Qui racconti il progetto: quale problema risolve, come l'hai costruito e che risultato ha portato.",
    tipo: "Sito web",
    anno: "2025",
    ruolo: "Qui il tuo ruolo, es. progettazione e sviluppo.",
    cosaServiva: "Qui spieghi cosa serviva: il problema da risolvere o l'obiettivo.",
    cosaHoFatto: ["Primo punto: cosa hai costruito.", "Secondo punto: una scelta tecnica.", "Terzo punto: un dettaglio di cui vai fiero."],
    risultato: "Qui il risultato, meglio se con un numero.",
    tecnologie: ["Dart", "Firebase"],
    sito: "https://example.com",
    // Cattura di prova: la sostituisci con quella del progetto
    cattura: { src: "/progetti/fantasannio/cattura.webp", larghezza: 1440, altezza: 3959 },
    immagini: [],
  },
  {
    slug: "progetto-2",
    titolo: "Progetto di esempio 2",
    descrizione: "Una frase che spiega cosa fa il progetto e per chi.",
    dettaglio:
      "Qui racconti il progetto: quale problema risolve, come l'hai costruito e che risultato ha portato.",
    tipo: "Gestionale",
    anno: "2024",
    tecnologie: ["JavaScript", "HTML", "CSS"],
    interno: true,
    immagini: [],
  },
  {
    slug: "progetto-3",
    titolo: "Progetto di esempio 3",
    descrizione: "Una frase che spiega cosa fa il progetto e per chi.",
    dettaglio:
      "Qui racconti il progetto: quale problema risolve, come l'hai costruito e che risultato ha portato.",
    tecnologie: ["Python", "SQL"],
    immagini: [],
  },
];

export const trovaProgetto = (slug: string) => progetti.find((p) => p.slug === slug);
