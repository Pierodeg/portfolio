import { notFound } from "next/navigation";
import MagneticButton from "@/components/MagneticButton";
import Reveal from "@/components/Reveal";
import { trovaProgetto } from "@/content/progetti";
import { sito } from "@/content/sito";
import FinestraSito from "./FinestraSito";
import ProjectCover from "./ProjectCover";
import TagList from "./TagList";

type Props = { params: Promise<{ slug: string }> };

export default async function ProjectDetails({ params }: Props) {
  const progetto = trovaProgetto((await params).slug);
  if (!progetto) notFound();

  const testi = sito.sezioni.progetti.dettaglio;
  const { cattura } = progetto;
  // Con la cattura la copertina (prima immagine) sarebbe un doppione; il segnaposto serve solo senza immagini
  const immagini = cattura ? progetto.immagini.slice(1) : progetto.immagini.length > 0 ? progetto.immagini : [undefined];
  const link = progetto.interno ? undefined : progetto.sito;
  const meta = [progetto.tipo, progetto.anno, progetto.interno && testi.interno].filter(Boolean);
  const caso = [
    { etichetta: testi.ruolo, testo: progetto.ruolo },
    { etichetta: testi.cosaServiva, testo: progetto.cosaServiva },
    { etichetta: testi.cosaHoFatto, punti: progetto.cosaHoFatto },
    { etichetta: testi.risultato, testo: progetto.risultato },
  ].filter((v) => v.testo || v.punti?.length);

  return (
    <>
      {meta.length > 0 && <p className="mt-8 font-mono text-xs tracking-[0.06em] text-fg-muted uppercase">{meta.join(" · ")}</p>}
      <h1 className={`${meta.length > 0 ? "mt-3" : "mt-8"} font-display text-4xl font-bold tracking-[0.02em] uppercase sm:text-6xl`}>
        {progetto.titolo}
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-fg-muted">{progetto.dettaglio}</p>
      <TagList tags={progetto.tecnologie} className="mt-6" />

      {(link || progetto.github) && (
        <div className="mt-10 flex flex-wrap gap-4">
          {link && (
            <MagneticButton href={link}>
              Visita il sito <span aria-hidden="true">↗</span>
            </MagneticButton>
          )}
          {progetto.github && (
            <MagneticButton href={progetto.github} variant="secondary">
              Codice su GitHub <span aria-hidden="true">↗</span>
            </MagneticButton>
          )}
        </div>
      )}

      {cattura && <FinestraSito progetto={{ ...progetto, cattura }} testi={testi} className="mt-16" />}

      {caso.length > 0 && (
        <dl className="mt-16 grid gap-10 border-t border-line pt-12">
          {caso.map((v) => (
            <Reveal key={v.etichetta} className="grid gap-3 md:grid-cols-[12rem_1fr] md:gap-10">
              <dt className="font-mono text-xs tracking-[0.06em] text-accent uppercase md:pt-1.5">{v.etichetta}</dt>
              <dd className="max-w-2xl text-fg-muted sm:text-lg">
                {v.punti ? (
                  <ul className="grid list-disc gap-2 pl-5 marker:text-accent">
                    {v.punti.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                ) : (
                  v.testo
                )}
              </dd>
            </Reveal>
          ))}
        </dl>
      )}

      {immagini.length > 0 && (
        <div className="mt-16 grid gap-6">
          {immagini.map((src, i) => (
            <ProjectCover
              key={src ?? "segnaposto"}
              src={src}
              titolo={progetto.titolo}
              sizes="(min-width: 1024px) 976px, 100vw"
              priority={i === 0 && !cattura}
            />
          ))}
        </div>
      )}
    </>
  );
}
