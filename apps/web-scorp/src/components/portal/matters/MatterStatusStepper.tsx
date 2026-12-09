"use client";

import { motion } from "framer-motion";
import { matterStatusLabel } from "@/lib/matter-labels";
import { MatterStatus } from "@khalandras/db-scorp";

const ORDER: MatterStatus[] = [MatterStatus.OPEN, MatterStatus.SUSPENDED, MatterStatus.CLOSED];

export function MatterStatusStepper({ status }: { status: MatterStatus }) {
  const idx = ORDER.indexOf(status);
  return (
    <ol className="flex flex-wrap gap-2 text-[10px] uppercase tracking-wide text-[var(--scorp-muted)]">
      {ORDER.map((s, i) => {
        const active = i === idx;
        const done = i < idx;
        return (
          <li key={s} className="relative rounded border border-[var(--scorp-border)] px-2 py-1">
            {active ? (
              <motion.span
                layoutId="matter-status-step"
                className="absolute inset-0 rounded bg-[var(--scorp-gold)]/10"
                transition={{ duration: 0.18 }}
              />
            ) : null}
            <span className={`relative z-[1] ${done ? "text-white/80" : active ? "text-[var(--scorp-gold)]" : ""}`}>
              {matterStatusLabel[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}