import EtichettaCifrata from "./testi/EtichettaCifrata";
import TestoEvidenziato from "./testi/TestoEvidenziato";
import TitoloParticelle from "./testi/TitoloParticelle";

type Props = { id?: string; etichetta?: string; titolo?: string; intro?: string };

/** Etichetta cifrata, titolo di particelle e intro con l'evidenziatore: la testa di ogni sezione */
export default function IntestazioneSezione({ id, etichetta, titolo, intro }: Props) {
  return (
    <header className="mb-12 max-w-2xl">
      {etichetta && <EtichettaCifrata testo={etichetta} />}
      {titolo && (
        <TitoloParticelle
          id={id}
          testo={titolo}
          className="font-display text-3xl font-bold tracking-[0.02em] uppercase sm:text-4xl"
        />
      )}
      {intro && (
        <p className="mt-4 text-lg text-fg-muted">
          <TestoEvidenziato testo={intro} />
        </p>
      )}
    </header>
  );
}
