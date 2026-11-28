import Image from "next/image";

type Props = { src?: string; titolo: string; sizes: string; priority?: boolean };

export default function ProjectCover({ src, titolo, sizes, priority = false }: Props) {
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-surface">
      {src ? (
        <Image
          src={src}
          alt={`Schermata di ${titolo}`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        // Segnaposto finché il progetto non ha foto
        <div
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center transition-transform duration-700 group-hover:scale-105"
          style={{ backgroundImage: "radial-gradient(var(--line) 1.5px, transparent 1.5px)", backgroundSize: "18px 18px" }}
        >
          <span className="rounded-full border border-line bg-surface px-4 py-1.5 font-mono text-xs text-fg-muted">
            {titolo}
          </span>
        </div>
      )}
    </div>
  );
}
