export type Progetto = {
  /** Parte dell'indirizzo: /progetti/slug */
  slug: string;
  titolo: string;
  /** Frase breve mostrata nella card */
  descrizione: string;
  /** Testo della pagina di dettaglio */
  dettaglio: string;
  tecnologie: string[];
  sito?: string;
  github?: string;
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
    tecnologie: ["Dart", "Firebase"],
    sito: "https://example.com",
    immagini: [],
  },
  {
    slug: "progetto-2",
    titolo: "Progetto di esempio 2",
    descrizione: "Una frase che spiega cosa fa il progetto e per chi.",
    dettaglio:
      "Qui racconti il progetto: quale problema risolve, come l'hai costruito e che risultato ha portato.",
    tecnologie: ["JavaScript", "HTML", "CSS"],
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
