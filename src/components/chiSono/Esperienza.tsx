import TagList from "@/components/projects/TagList";
import Reveal from "@/components/Reveal";
import type { sito } from "@/content/sito";

type Props = { testi: (typeof sito)["sezioni"]["chiSono"]["esperienza"] };

/** Lavori sotto la presentazione di Chi sono: ruolo, azienda, periodo, attività e tecnologie */
export default function Esperienza({ testi }: Props) {
  return (
    <Reveal className="max-w-2xl">
      <h3 className="font-mono text-xs tracking-[0.06em] text-fg-muted uppercase">{testi.titolo}</h3>
      <ol className="mt-3 grid gap-8">
        {testi.voci.map((voce) => (
          <li key={`${voce.azienda}-${voce.periodo}`} className="border-l border-line pl-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h4 className="font-display text-lg font-bold tracking-[0.02em] uppercase">
                {voce.ruolo} <span className="text-accent">· {voce.azienda}</span>
              </h4>
              <p className="font-mono text-xs text-fg-muted">{voce.periodo}</p>
            </div>
            <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm text-fg-muted marker:text-accent">
              {voce.attivita.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <TagList tags={voce.tecnologie} className="mt-3" />
          </li>
        ))}
      </ol>
    </Reveal>
  );
}
