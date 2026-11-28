import { sito } from "@/content/sito";

export default function Footer() {
  return (
    <footer data-tone="dark" className="border-t border-line">
      <div className="mx-auto max-w-5xl px-6 py-8 text-sm text-fg-muted">
        © {sito.hero.nome} · {sito.hero.ruoli[0]}
      </div>
    </footer>
  );
}
