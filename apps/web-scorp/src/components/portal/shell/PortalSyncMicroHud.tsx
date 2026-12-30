"use client";

export type PortalSyncHudCode = "AUTH" | "SYNC" | "PAUSE" | null;

export function PortalSyncMicroHud({ code }: { code: PortalSyncHudCode }) {
  if (!code) return null;
  const label = code === "AUTH" ? "AUTH" : code === "PAUSE" ? "PAUSE" : "SYNC";
  return (
    <span
      className="font-portal-mono text-[9px] uppercase tracking-widest text-[var(--portal-cyber-accent-dim)]"
      title="État de liaison cabinet"
    >
      {label}
    </span>
  );
}