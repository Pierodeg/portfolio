import Link from "next/link";
import TestoElastico from "@/components/testi/TestoElastico";
import type { Progetto } from "@/content/progetti";
import ProjectCover from "./ProjectCover";
import TagList from "./TagList";

export default function ProjectCard({ progetto }: { progetto: Progetto }) {
  return (
    <Link
      href={`/progetti/${progetto.slug}`}
      className="group flex h-full flex-col rounded-3xl border border-line bg-surface-raised p-3 transition-colors duration-300 hover:border-accent"
    >
      <ProjectCover
        src={progetto.immagini[0]}
        titolo={progetto.titolo}
        sizes="(min-width: 1024px) 320px, (min-width: 768px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col px-3 pt-5 pb-3">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-xl font-bold tracking-[0.02em] uppercase">
            <TestoElastico testo={progetto.titolo} />
          </h3>
          <span
            aria-hidden="true"
            className="text-fg-muted transition duration-300 group-hover:translate-x-1 group-hover:text-accent"
          >
            →
          </span>
        </div>
        <p className="mt-2 mb-5 text-fg-muted">{progetto.descrizione}</p>
        <TagList tags={progetto.tecnologie} className="mt-auto" />
      </div>
    </Link>
  );
}
