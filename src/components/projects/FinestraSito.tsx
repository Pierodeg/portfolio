import Image from "next/image";
import type { Progetto } from "@/content/progetti";
import type { sito } from "@/content/sito";

type Props = {
  progetto: Progetto & { cattura: NonNullable<Progetto["cattura"]> };
  testi: (typeof sito)["sezioni"]["progetti"]["dettaglio"];
  className?: string;
};

/** Finestra del browser con la cattura a pagina intera del sito, da scorrere al suo interno */
export default function FinestraSito({ progetto, testi, className = "" }: Props) {
  const { cattura, interno, titolo } = progetto;
  const link = interno ? undefined : progetto.sito;
  const indirizzo = interno ? testi.interno : link ? new URL(link).hostname.replace(/^www\./, "") : titolo;

  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-surface ${className}`}>
      <div className="flex h-11 items-center gap-4 border-b border-line px-4">
        <div aria-hidden="true" className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <i key={i} className="size-2.5 rounded-full bg-line" />
          ))}
        </div>
        <p className="min-w-0 flex-1 truncate rounded-full border border-line px-3 py-1 text-center font-mono text-xs text-fg-muted">
          {indirizzo}
        </p>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 font-mono text-xs tracking-[0.06em] uppercase transition-colors hover:text-accent"
          >
            {testi.apri} <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
      {/* Area scorrevole: raggiungibile da tastiera per scorrere con le frecce */}
      <div tabIndex={0} role="region" aria-label={titolo} className="aspect-[3/4] overflow-y-auto [scrollbar-width:thin] sm:aspect-[16/10]">
        <Image
          src={cattura.src}
          width={cattura.larghezza}
          height={cattura.altezza}
          alt={`${testi.cattura} ${titolo}`}
          sizes="(min-width: 1024px) 976px, 100vw"
          preload
          className="block h-auto w-full"
        />
      </div>
    </div>
  );
}
