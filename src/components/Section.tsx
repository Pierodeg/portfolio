import type { ReactNode } from "react";
import IntestazioneSezione from "./IntestazioneSezione";

type Props = {
  id: string;
  tone: "dark" | "light";
  /** Piccola etichetta in stile codice sopra il titolo, si decifra quando entra nello schermo */
  etichetta?: string;
  /** Si forma da particelle quando entra nello schermo */
  title?: string;
  /** Le parti tra [[ ]] vengono evidenziate */
  intro?: string;
  /** Livello decorativo dietro al contenuto (es. canvas animato) */
  background?: ReactNode;
  className?: string;
  /** Lascia uscire lo sfondo oltre i bordi della sezione (es. sfumature che invadono le sezioni vicine) */
  sborda?: boolean;
  /** Facoltativo: senza contenuto (né titolo) resta solo lo sfondo */
  children?: ReactNode;
};

export default function Section({ id, tone, etichetta, title, intro, background, className = "", sborda = false, children }: Props) {
  const titleId = title ? `${id}-title` : undefined;
  // overflow-clip (non hidden) lascia funzionare gli sfondi "sticky"
  const layered = background ? `relative ${sborda ? "" : "overflow-clip"}` : "";

  return (
    <section
      id={id}
      data-tone={tone}
      aria-labelledby={titleId}
      className={`scroll-mt-20 text-fg ${layered} ${className}`}
    >
      {background}
      {(title || intro || children) && (
        <div className={`mx-auto w-full max-w-5xl px-6 py-24 sm:py-32 ${background ? "relative" : ""}`}>
          {(etichetta || title || intro) && <IntestazioneSezione id={titleId} etichetta={etichetta} titolo={title} intro={intro} />}
          {children}
        </div>
      )}
    </section>
  );
}
