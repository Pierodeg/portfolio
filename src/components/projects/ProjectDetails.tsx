import { notFound } from "next/navigation";
import MagneticButton from "@/components/MagneticButton";
import { trovaProgetto } from "@/content/progetti";
import ProjectCover from "./ProjectCover";
import TagList from "./TagList";

type Props = { params: Promise<{ slug: string }> };

export default async function ProjectDetails({ params }: Props) {
  const progetto = trovaProgetto((await params).slug);
  if (!progetto) notFound();

  const immagini = progetto.immagini.length > 0 ? progetto.immagini : [undefined];

  return (
    <>
      <h1 className="mt-8 font-display text-4xl font-bold tracking-[0.02em] uppercase sm:text-6xl">{progetto.titolo}</h1>
      <p className="mt-6 max-w-2xl text-lg text-fg-muted">{progetto.dettaglio}</p>
      <TagList tags={progetto.tecnologie} className="mt-6" />

      {(progetto.sito || progetto.github) && (
        <div className="mt-10 flex flex-wrap gap-4">
          {progetto.sito && (
            <MagneticButton href={progetto.sito}>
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

      <div className="mt-16 grid gap-6">
        {immagini.map((src, i) => (
          <ProjectCover
            key={src ?? "segnaposto"}
            src={src}
            titolo={progetto.titolo}
            sizes="(min-width: 1024px) 976px, 100vw"
            priority={i === 0}
          />
        ))}
      </div>
    </>
  );
}
