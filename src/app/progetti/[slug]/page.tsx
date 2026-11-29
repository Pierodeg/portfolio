import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ProjectDetails from "@/components/projects/ProjectDetails";
import Section from "@/components/Section";
import { progetti, trovaProgetto } from "@/content/progetti";
import { sito } from "@/content/sito";

export function generateStaticParams() {
  return progetti.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/progetti/[slug]">): Promise<Metadata> {
  const progetto = trovaProgetto((await params).slug);
  if (!progetto) return {};
  return { title: `${progetto.titolo} — ${sito.hero.nome}`, description: progetto.descrizione };
}

export default function ProgettoPage({ params }: PageProps<"/progetti/[slug]">) {
  return (
    <main>
      <Section id="progetto" tone="dark" className="min-h-svh">
        <Link href="/#tutti-i-progetti" className="text-sm text-fg-muted transition-colors hover:text-fg">
          ← Tutti i progetti
        </Link>
        {/* I dati che dipendono dall'URL stanno dentro Suspense (richiesto da Next 16) */}
        <Suspense fallback={<div className="mt-8 min-h-96" />}>
          <ProjectDetails params={params} />
        </Suspense>
      </Section>
    </main>
  );
}
