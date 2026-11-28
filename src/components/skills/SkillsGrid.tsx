import Reveal from "@/components/Reveal";
import { sito } from "@/content/sito";
import AiAnimation from "./AiAnimation";
import AutomationAnimation from "./AutomationAnimation";
import CodeAnimation from "./CodeAnimation";
import SkillCard from "./SkillCard";

const animazioni = {
  sviluppo: CodeAnimation,
  ia: AiAnimation,
  automazioni: AutomationAnimation,
};

export default function SkillsGrid() {
  return (
    <div className="flex flex-col gap-8">
      {sito.competenze.map((skill, i) => {
        const Animazione = animazioni[skill.id];
        // Su desktop l'animazione si alterna a destra e a sinistra
        return (
          <Reveal key={skill.id} delay={0.05}>
            <SkillCard titolo={skill.titolo} descrizione={skill.descrizione} invertita={i % 2 === 1}>
              <Animazione />
            </SkillCard>
          </Reveal>
        );
      })}
    </div>
  );
}
