"use client";

import type { ReactNode } from "react";
import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";
import { VitrineBootGlitch } from "@/components/public/VitrineBootGlitch";
import { VitrineCrtLayer } from "@/components/public/VitrineCrtLayer";
import { VitrineIntroHandshake } from "@/components/public/VitrineIntroHandshake";
import { VitrineIntroSyncLine } from "@/components/public/VitrineIntroSyncLine";
import { VitrineNavGlitch } from "@/components/public/VitrineNavGlitch";

export function VitrineIntroShell({ children }: { children: ReactNode }) {
  const { shellClass } = useVitrineIntro();

  return (
    <div
      className={`scorp-vitrine-bg scorp-vitrine-hud-shell scorp-vitrine-vignette flex min-h-screen flex-col ${shellClass}`}
    >
      <VitrineIntroSyncLine />
      <VitrineIntroHandshake />
      <VitrineBootGlitch />
      <VitrineCrtLayer />
      <VitrineNavGlitch />
      {children}
    </div>
  );
}
