"use client";

import { useReducedMotion } from "@/lib/use-reduced-motion";

export function LoginSeal({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`flex justify-center ${className}`} aria-hidden>
      <svg
        className={reduce ? "" : "scorp-seal-spin scorp-login-seal-glow"}
        width="120"
        height="120"
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="100" cy="100" r="98" stroke="var(--scorp-gold)" strokeWidth="0.65" opacity="0.5" />
        <path d="M100 28 L172 100 L100 172 L28 100 Z" stroke="var(--scorp-gold-dim)" strokeWidth="0.65" opacity="0.45" />
      </svg>
    </div>
  );
}
