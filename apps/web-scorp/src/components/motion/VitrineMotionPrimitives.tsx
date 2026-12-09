"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

export const VITRINE_EASE = [0.22, 1, 0.36, 1] as const;
const DURATION = 0.38;

export function VitrineMotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: VITRINE_EASE, duration: DURATION }}>
      {children}
    </MotionConfig>
  );
}

export function VitrineSectionReveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: DURATION, ease: VITRINE_EASE }}
    >
      {children}
    </motion.div>
  );
}

const list = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION, ease: VITRINE_EASE } },
};

export function VitrineStaggerList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.ul className={className} variants={list} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}>
      {children}
    </motion.ul>
  );
}

export function VitrineStaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.li className={className} variants={item}>
      {children}
    </motion.li>
  );
}

export function VitrineProfileFilter({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            className={`relative rounded-full px-3 py-1 text-xs ${
              active ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"
            }`}
            onClick={() => onChange(o.id)}
          >
            {active ? (
              <motion.span
                layoutId="vitrine-honoraires-profile"
                className="absolute inset-0 rounded-full border border-[var(--scorp-gold)]/40 bg-[var(--scorp-gold)]/10"
                transition={{ duration: 0.28, ease: VITRINE_EASE }}
              />
            ) : null}
            <span className="relative z-[1]">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}