import ChiSono from "@/components/chiSono/ChiSono";
import ContactLinks from "@/components/contact/ContactLinks";
import Hero from "@/components/hero/Hero";
import IntestazioneSezione from "@/components/IntestazioneSezione";
import NastroProgetti from "@/components/projects/nastro/NastroProgetti";
import ProjectGrid from "@/components/projects/ProjectGrid";
import Section from "@/components/Section";
import CosaFaccio from "@/components/skills/cosaFaccio/CosaFaccio";
import SkillsGrid from "@/components/skills/SkillsGrid";
import StackLab from "@/components/stack/lab/StackLab";
import { progetti } from "@/content/progetti";
import { sito } from "@/content/sito";

const testa = (s: { etichetta: string; titolo: string; intro: string }) => ({
  etichetta: s.etichetta,
  title: s.titolo,
  intro: s.intro,
});

const cardNastro = progetti.map((p) => ({ titolo: p.titolo, slug: p.slug, video: p.video, immagine: p.immagini[0] }));

export default function Home() {
  const { sezioni } = sito;

  return (
    <main>
      <Hero />

      <Section id="chi-sono" tone="dark">
        <ChiSono testi={sezioni.chiSono} />
      </Section>

      <Section
        id="competenze"
        tone="dark"
        background={
          <CosaFaccio
            competenze={sito.competenze}
            testi={sezioni.competenze}
            versioneStatica={
              <div className="mx-auto w-full max-w-5xl px-6 py-24 sm:py-32">
                <IntestazioneSezione
                  etichetta={sezioni.competenze.etichetta}
                  titolo={sezioni.competenze.titolo}
                  intro={sezioni.competenze.intro}
                />
                <SkillsGrid />
              </div>
            }
          />
        }
      />

      <Section
        id="progetti"
        tone="dark"
        background={
          <NastroProgetti
            progetti={cardNastro}
            testi={sezioni.progetti}
            versioneStatica={
              <div className="mx-auto w-full max-w-5xl px-6 py-24 sm:py-32">
                <IntestazioneSezione
                  etichetta={sezioni.progetti.etichetta}
                  titolo={sezioni.progetti.titolo}
                  intro={sezioni.progetti.intro}
                />
                <ProjectGrid />
              </div>
            }
          />
        }
      />

      <Section
        id="stack"
        tone="dark"
        sborda
        background={
          <StackLab
            strumenti={sito.stack}
            testi={sezioni.stack}
            versioneStatica={
              <div className="mx-auto w-full max-w-5xl px-6 py-24 sm:py-32">
                <IntestazioneSezione etichetta={sezioni.stack.etichetta} titolo={sezioni.stack.titolo} intro={sezioni.stack.intro} />
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {sito.stack.map((s) => (
                    <li key={s.nome} className="rounded-2xl border border-line bg-surface-raised p-5">
                      <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">{s.categoria}</p>
                      <p className="mt-2 font-display text-xl font-bold uppercase">{s.nome}</p>
                      <p className="mt-2 text-fg-muted">{s.descrizione}</p>
                      {s.contesto && <p className="mt-3 font-mono text-xs tracking-[0.06em] text-accent uppercase">{s.contesto}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            }
          />
        }
      />

      <Section id="contatti" tone="dark" {...testa(sezioni.contatti)}>
        <ContactLinks />
      </Section>
    </main>
  );
}
