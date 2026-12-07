const domains = [
  {
    id: "01",
    title: "Legal",
    featured: true,
    text: "Garde à vue, instruction, audience et exécution des peines. Défense structurée à chaque étape, de l'audition au jugement.",
    detail: "Procédure, nullités, peines",
  },
  {
    id: "02",
    title: "Inquiry",
    featured: false,
    text: "Capacité groupe : enquête privée, filatures et consolidation de preuves au service des dossiers des associés.",
    detail: null,
  },
  {
    id: "03",
    title: "Strategy",
    featured: false,
    text: "Anticipation des risques judiciaires, conseil préventif et sécurisation des décisions.",
    detail: null,
  },
];

export function DomainGrid() {
  const [penal, ...rest] = domains;
  return (
    <div className="scorp-domain-bento grid gap-4 md:grid-cols-2 md:grid-rows-2 md:gap-5">
      <article className="scorp-marble-surface scorp-hud-panel scorp-hud-interactive scorp-hud-chroma-hover scorp-hud-reticle-hover scorp-card-lift scorp-focus-ring group relative overflow-hidden p-8 md:col-span-1 md:row-span-2 md:p-10">
        <p className="scorp-hud-pole-label">
          POLE_{penal.id} · Priorité du groupe
        </p>
        <h3 className="font-display mt-4 text-3xl text-white">{penal.title}</h3>
        <p className="mt-4 text-sm leading-relaxed text-[var(--scorp-muted)] md:text-base">{penal.text}</p>
        {penal.detail ? (
          <p className="mt-6 text-xs uppercase tracking-wider text-[var(--scorp-gold-dim)]">{penal.detail}</p>
        ) : null}
        <div className="pointer-events-none absolute -bottom-8 -right-8 h-40 w-40 rounded-full bg-[var(--scorp-gold)] opacity-[0.04] blur-2xl transition-opacity group-hover:opacity-[0.07]" />
      </article>
      {rest.map((d) => (
        <article
          key={d.title}
          className="scorp-marble-surface scorp-hud-panel scorp-hud-interactive scorp-hud-chroma-hover scorp-hud-reticle-hover scorp-card-lift scorp-focus-ring flex flex-col justify-center p-6 md:p-8"
        >
          <p className="scorp-hud-pole-label">POLE_{d.id}</p>
          <h3 className="font-display mt-2 text-xl text-white">{d.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--scorp-muted)]">{d.text}</p>
        </article>
      ))}
    </div>
  );
}