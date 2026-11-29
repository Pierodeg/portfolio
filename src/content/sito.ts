// Tutti i testi del sito: modifica qui senza toccare i componenti
export const sito = {
  meta: {
    title: "Piero De Girolamo — Full-stack developer",
    description:
      "Portfolio di Piero De Girolamo, full-stack developer: app, siti web, intelligenza artificiale e automazioni.",
  },
  hero: {
    nome: "Piero De Girolamo",
    // Si alternano con l'effetto di cifratura: aggiungi o cambia le voci qui
    ruoli: ["Full-stack developer", "AI developer", "Automation builder"],
    logo: ["<PDG/>", "<DEV/>", "<AI/>"],
    etichette: { nome: "// nome", ruolo: "// ruolo" },
    suggerimento: "Muovi la luce",
    caricamento: {
      aria: "Caricamento dei punti",
      errore: "Impossibile caricare",
      erroreDettaglio: "Ricarica la pagina per riprovare",
    },
  },
  // Nelle intro la parola tra [[ ]] viene evidenziata dalla barra viola
  sezioni: {
    // Bozza: sostituisci con le tue parole
    chiSono: {
      etichetta: "// chi sono",
      titolo: "Chi sono",
      intro:
        "Sono Piero, full-stack developer. Costruisco app e siti completi, dall'interfaccia al database, e integro l'[[intelligenza artificiale]] dove porta un vantaggio concreto. Curo i dettagli che si vedono e quelli che non si vedono: codice pulito, interfacce veloci e animazioni come quelle di questo sito.",
      foto: { src: "/chi-sono/piero.webp", alt: "Ritratto di Piero De Girolamo", larghezza: 1122, altezza: 1402 },
      // Una voce per lavoro, dalla più recente
      esperienza: {
        titolo: "Esperienza",
        voci: [
          {
            ruolo: "Full-stack developer",
            azienda: "Ordinoo",
            periodo: "2025 – oggi",
            attivita: [
              "Sviluppo nuove funzionalità, sia nell'interfaccia sia nella struttura dell'app.",
              "Individuo e risolvo i bug.",
              "Integro l'intelligenza artificiale nell'app tramite chiamate a modelli LLM.",
              "Collego l'app a servizi esterni tramite API e gestisco i dati su Firebase.",
            ],
            tecnologie: ["Dart", "API", "LLM", "Firebase"],
          },
        ],
      },
    },
    competenze: {
      etichetta: "// skills",
      titolo: "Cosa faccio",
      // Voce della navbar
      menu: "Cosa faccio",
      intro: "Dall'interfaccia al database, fino all'[[intelligenza artificiale]]: ecco cosa posso costruire.",
    },
    progetti: {
      etichetta: "// progetti",
      titolo: "Progetti",
      intro: "Una selezione dei [[lavori]] che ho realizzato.",
      // Sezione a nastro: titolo su due righe che scorrono in direzioni opposte
      nastro: {
        titolo: ["Progetti in", "Movimento"],
        descrizione: "Siti, app e automazioni che ho costruito: scorri e guardali passare.",
        categorie: ["Web", "App", "IA", "Automazioni"],
        tutti: "Tutti i progetti",
      },
    },
    stack: {
      etichetta: "// stack",
      titolo: "Stack tecnologico",
      intro: "Gli strumenti con cui lavoro [[ogni giorno]].",
      // Galleria curva: testi dell'interfaccia
      lab: {
        lista: "Lista",
        griglia: "Griglia",
        piede: "Gli strumenti con cui lavoro",
        marchio: "Stack",
        suoni: "Suoni",
        strumento: "Strumento",
        chiudi: "Chiudi",
        colori: ["Nero", "Rosso", "Verde", "Giallo", "Blu"],
      },
    },
    contatti: {
      etichetta: "// contatti",
      titolo: "Contatti",
      intro: "Hai un progetto in mente o una posizione aperta? [[Scrivimi]], rispondo volentieri.",
    },
  },
  competenze: [
    {
      id: "sviluppo",
      titolo: "Sviluppo app e siti",
      descrizione: "App e siti web completi: interfaccia, logica e database, dalla prima riga di codice alla messa online.",
    },
    {
      id: "ia",
      titolo: "Lavoro con l'IA",
      descrizione: "Integro l'intelligenza artificiale nei prodotti: analisi di testi, assistenti, generazione di contenuti.",
    },
    {
      id: "automazioni",
      titolo: "Creo automazioni",
      descrizione: "Collego servizi e strumenti perché il lavoro ripetitivo si faccia da solo: ordini, notifiche, report.",
    },
  ],
  // Una card per strumento nella galleria curva: aggiungine altri in fondo
  stack: [
    { nome: "Dart", sigla: "DART", categoria: "Linguaggio", descrizione: "Il linguaggio delle mie app con Flutter: un solo codice per Android e iOS." },
    { nome: "JavaScript", sigla: "JS", categoria: "Linguaggio", descrizione: "Interfacce web interattive, dal browser fino al server." },
    { nome: "Python", sigla: "PY", categoria: "Linguaggio", descrizione: "Script, automazioni e integrazioni con l'intelligenza artificiale." },
    { nome: "SQL", sigla: "SQL", categoria: "Database", descrizione: "Interrogo, filtro e organizzo i dati dei database relazionali." },
    { nome: "HTML", sigla: "HTML", categoria: "Web", descrizione: "La struttura delle pagine, scritta in modo pulito e accessibile." },
    { nome: "CSS", sigla: "CSS", categoria: "Web", descrizione: "Layout, animazioni e stili che si adattano a ogni schermo." },
    { nome: "Firebase", sigla: "FIRE", categoria: "Cloud", descrizione: "Accessi, database in tempo reale e hosting per le mie app." },
    { nome: "Database relazionali", sigla: "DB REL", categoria: "Database", descrizione: "Tabelle e relazioni progettate per dati strutturati e affidabili." },
    { nome: "Database NoSQL", sigla: "NOSQL", categoria: "Database", descrizione: "Documenti flessibili per dati che cambiano e crescono in fretta." },
  ],
  // Segnaposto: sostituisci con i tuoi dati. I campi vuoti ("") non vengono mostrati
  contatti: {
    slogan: "Lavoriamo insieme",
    email: "tuaemail@example.com",
    linkedin: "https://www.linkedin.com/in/tuo-profilo",
    github: "https://github.com/tuo-username",
  },
} as const;
