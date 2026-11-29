type Props = { tags: readonly string[]; className?: string };

export default function TagList({ tags, className = "" }: Props) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {tags.map((tag) => (
        <li key={tag} className="rounded-full border border-line px-3 py-1 font-mono text-xs text-fg-muted">
          {tag}
        </li>
      ))}
    </ul>
  );
}
