"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { LoginSeal } from "@/components/public/LoginSeal";

export function AuthAccreditationSequence({
  active,
  onComplete,
}: {
  active: boolean;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onComplete();
      return;
    }
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 700),
      setTimeout(() => setPhase(3), 1100),
      setTimeout(() => onComplete(), 1200),
    ];
    return () => timers.forEach(clearTimeout);
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050506]/95"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[var(--scorp-gold)] to-transparent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: phase >= 1 ? 1 : 0 }}
          transition={{ duration: 0.4 }}
        />
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: phase >= 2 ? 1 : 0.92, opacity: phase >= 2 ? 1 : 0 }}
          className="relative z-10 flex flex-col items-center gap-4 px-6 text-center"
        >
          <LoginSeal className="[&_svg]:h-24 [&_svg]:w-24" />
          <p className="font-display text-sm tracking-[0.25em] text-[var(--scorp-gold)]">
            {phase >= 3 ? "OUVERTURE DE L'ESPACE INTERNE…" : "ACCRÉDITATION VÉRIFIÉE"}
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}