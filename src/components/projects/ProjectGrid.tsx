import Reveal from "@/components/Reveal";
import { progetti } from "@/content/progetti";
import ProjectCard from "./ProjectCard";

export default function ProjectGrid() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {progetti.map((progetto, i) => (
        <Reveal key={progetto.slug} delay={(i % 3) * 0.1}>
          <ProjectCard progetto={progetto} />
        </Reveal>
      ))}
    </div>
  );
}
