"use client";

import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";

export function VitrineIntroSyncLine() {
  const { phase } = useVitrineIntro();
  if (phase !== "sync" && phase !== "handshake") return null;

  return (
    <div className="scorp-intro-overlay pointer-events-none" aria-hidden>
      <span className="scorp-intro-sync-line" />
    </div>
  );
}
