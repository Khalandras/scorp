"use client";

import { ScrollReveal } from "@/components/public/ScrollReveal";

export function ArticleBodyReveal({ body }: { body: string }) {
  return (
    <ScrollReveal>
      <article className="prose prose-invert mt-8 max-w-none whitespace-pre-wrap text-sm leading-relaxed text-[var(--scorp-muted)]">
        {body}
      </article>
    </ScrollReveal>
  );
}
