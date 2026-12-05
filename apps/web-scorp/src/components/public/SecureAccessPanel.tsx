import type { ReactNode } from "react";
import { LoginSealBackdrop } from "@/components/public/three/LoginSealBackdrop";

type SecureAccessPanelProps = {
  channelLabel: string;
  children: ReactNode;
  className?: string;
};

export function SecureAccessPanel({ channelLabel, children, className = "" }: SecureAccessPanelProps) {
  return (
    <div
      className={`scorp-secure-access-panel relative scorp-vitrine-hud-shell scorp-vitrine-hud-shell--local scorp-hero-perspective overflow-hidden p-8 md:p-10 ${className}`}
    >
      <LoginSealBackdrop />
      <p className="relative z-[1] font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--scorp-signal-cold)]">
        {channelLabel}
      </p>
      <div className="relative z-[1]">{children}</div>
    </div>
  );
}
