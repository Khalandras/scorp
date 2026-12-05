import { facadeCharter } from "@/content/facade";

export function CharterList() {
  return (
    <ul className="space-y-5">
      {facadeCharter.map((item) => (
        <li key={item.n} className="flex gap-5 border-b border-[var(--scorp-border)] pb-5 last:border-0">
          <span className="font-display text-2xl text-[var(--scorp-gold)]">{item.n}</span>
          <div>
            <p className="font-medium text-white">{item.title}</p>
            <p className="mt-1 text-sm text-[var(--scorp-muted)]">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
