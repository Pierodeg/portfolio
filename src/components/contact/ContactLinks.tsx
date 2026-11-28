import MagneticButton from "@/components/MagneticButton";
import TestoElastico from "@/components/testi/TestoElastico";
import { sito } from "@/content/sito";
import { IconaGitHub, IconaLinkedIn, IconaPosta } from "./IconeContatti";

export default function ContactLinks() {
  const { slogan, email, linkedin, github } = sito.contatti;

  return (
    <div>
      <p className="mb-10 font-display text-[clamp(44px,9vw,112px)] leading-[0.95] tracking-[0.01em] uppercase">
        <TestoElastico testo={slogan} variante="sottile" />
      </p>
      {email && (
        <a
          href={`mailto:${email}`}
          className="block text-2xl font-semibold tracking-tight break-all transition-colors hover:text-accent sm:text-4xl"
        >
          {email}
        </a>
      )}
      <div className="mt-10 flex flex-wrap gap-4">
        {email && (
          <MagneticButton href={`mailto:${email}`}>
            <IconaPosta /> Scrivimi <span aria-hidden="true">→</span>
          </MagneticButton>
        )}
        {linkedin && (
          <MagneticButton href={linkedin} variant="secondary">
            <IconaLinkedIn /> LinkedIn <span aria-hidden="true">↗</span>
          </MagneticButton>
        )}
        {github && (
          <MagneticButton href={github} variant="secondary">
            <IconaGitHub /> GitHub <span aria-hidden="true">↗</span>
          </MagneticButton>
        )}
      </div>
    </div>
  );
}
