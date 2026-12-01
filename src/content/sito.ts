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
      etichetta: "// competenze",
      titolo: "Cosa faccio",
      // Voce della navbar
      menu: "Cosa faccio",
      intro: "Dall'interfaccia al database, fino all'[[intelligenza artificiale]]: ecco su cosa lavoro.",
    },
    progetti: {
      etichetta: "// progetti",
      titolo: "Progetti",
      intro: "Una selezione dei [[lavori]] che ho realizzato.",
      // Sezione a nastro: titolo su due righe che scorrono in direzioni opposte
      nastro: {
        titolo: ["I miei", "Progetti"],
        descrizione: "Siti e app che ho costruito: scorri e guardali passare.",
        categorie: ["Web", "App", "Gestionali"],
        tutti: "Tutti i progetti",
      },
      // Pagina di ogni progetto
      dettaglio: {
        ruolo: "Ruolo",
        cosaServiva: "Cosa serviva",
        cosaHoFatto: "Cosa ho fatto",
        risultato: "Risultato",
        interno: "App interna",
        apri: "Apri il sito",
        cattura: "Schermata completa di",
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
        // In alto al centro: dice cosa si sta guardando
        descrizione: "Le tecnologie con cui costruisco app e siti: scorri e apri una card per i dettagli.",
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
      descrizione: "App mobile in Flutter, per Android e iOS da un solo codice, e siti in React e Next.js: dall'interfaccia al database.",
    },
    {
      id: "ia",
      titolo: "Lavoro con l'IA",
      descrizione: "Integro i modelli linguistici (LLM) nelle app tramite API e uso l'IA anche per sviluppare più in fretta.",
    },
    {
      id: "automazioni",
      titolo: "Creo automazioni",
      descrizione: "Automatizzo i compiti ripetitivi: i dati passano da uno strumento all'altro e il lavoro si fa da solo.",
    },
  ],
  // Una card per strumento nella galleria curva, nell'ordine in cui scorrono. Il contesto (dove lo uso) si vede aprendo la card
  stack: [
    {
      nome: "Flutter",
      sigla: "FLUTTER",
      categoria: "Framework",
      descrizione: "Il framework con cui costruisco app per Android e iOS partendo da un solo codice.",
      contesto: "In Ordinoo e in 5 app personali",
    },
    {
      nome: "Dart",
      sigla: "DART",
      categoria: "Linguaggio",
      descrizione: "Il linguaggio di Flutter: lo scrivo ogni giorno per le app mobile.",
      contesto: "Ogni giorno in Ordinoo, da un anno",
    },
    {
      nome: "Next.js",
      sigla: "NEXT",
      categoria: "Framework",
      descrizione: "Siti React veloci e ben indicizzati, con le pagine preparate sul server.",
      contesto: "In 2 siti, compreso questo",
    },
    {
      nome: "React",
      sigla: "REACT",
      categoria: "Framework",
      descrizione: "Interfacce fatte di componenti riutilizzabili che si aggiornano con i dati.",
      contesto: "In 4 siti, compreso questo",
    },
    {
      nome: "TypeScript",
      sigla: "TS",
      categoria: "Linguaggio",
      descrizione: "JavaScript con i tipi: trovo gli errori mentre scrivo, non quando il sito è online.",
      contesto: "In 3 progetti, compreso questo",
    },
    {
      nome: "JavaScript",
      sigla: "JS",
      categoria: "Linguaggio",
      descrizione: "Interfacce web interattive, dal browser fino al server.",
      contesto: "Nei siti con React e Vite",
    },
    {
      nome: "HTML",
      sigla: "HTML",
      categoria: "Web",
      descrizione: "La struttura delle pagine, scritta in modo pulito e accessibile.",
      contesto: "In ogni sito che ho realizzato",
    },
    {
      nome: "CSS",
      sigla: "CSS",
      categoria: "Web",
      descrizione: "Layout, animazioni e stili che si adattano a ogni schermo.",
      contesto: "I layout e le animazioni di tutti i miei siti",
    },
    {
      nome: "Three.js",
      sigla: "3D",
      categoria: "Grafica 3D",
      descrizione: "Grafica 3D e particelle nel browser, con WebGL.",
      contesto: "Il busto e le particelle di questo sito",
    },
    {
      nome: "Firebase",
      sigla: "FIRE",
      categoria: "Cloud",
      descrizione: "Accessi, database in tempo reale e hosting per le mie app.",
      contesto: "In Ordinoo e in 5 progetti personali",
    },
    {
      nome: "API REST",
      sigla: "API",
      categoria: "Integrazioni",
      descrizione: "Collego app e siti a servizi esterni per scambiare dati.",
      contesto: "Ogni giorno in Ordinoo",
    },
    {
      nome: "LLM",
      sigla: "LLM",
      categoria: "Intelligenza artificiale",
      descrizione: "Porto i modelli linguistici dentro le app: testi, risposte e funzioni intelligenti.",
      contesto: "In Ordinoo, dentro l'app",
    },
    {
      nome: "Python",
      sigla: "PY",
      categoria: "Linguaggio",
      descrizione: "Script, automazioni e integrazioni con l'intelligenza artificiale.",
      contesto: "In progetti personali, anche di automazione",
    },
    {
      nome: "Java",
      sigla: "JAVA",
      categoria: "Linguaggio",
      descrizione: "Programmazione a oggetti: classi, ereditarietà e strutture dati.",
      contesto: "In piccoli progetti di studio",
    },
    {
      nome: "C",
      sigla: "C",
      categoria: "Linguaggio",
      descrizione: "Il linguaggio vicino alla macchina: memoria, puntatori e algoritmi.",
      contesto: "In progetti di studio",
    },
    {
      nome: "SQL",
      sigla: "SQL",
      categoria: "Database",
      descrizione: "Progetto e interrogo database relazionali: tabelle, relazioni e query.",
      contesto: "In diversi progetti, anche personali",
    },
    {
      nome: "Database NoSQL",
      sigla: "NOSQL",
      categoria: "Database",
      descrizione: "Documenti flessibili per dati che cambiano e crescono in fretta.",
      contesto: "Firestore, nei progetti con Firebase",
    },
    {
      nome: "Git",
      sigla: "GIT",
      categoria: "Strumenti",
      descrizione: "Tengo traccia di ogni modifica al codice, lavoro su rami separati e non perdo niente.",
      contesto: "In 11 progetti, compreso questo",
    },
  ],
  // Segnaposto: sostituisci con i tuoi dati. I campi vuoti ("") non vengono mostrati
  contatti: {
    slogan: "Lavoriamo insieme",
    email: "tuaemail@example.com",
    linkedin: "https://www.linkedin.com/in/tuo-profilo",
    github: "https://github.com/tuo-username",
  },
} as const;
