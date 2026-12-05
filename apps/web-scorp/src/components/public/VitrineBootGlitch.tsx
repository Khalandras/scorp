"use client";

import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";

export function VitrineBootGlitch() {
  const { phase } = useVitrineIntro();
  if (phase !== "handshake") return null;

  return (
    <>
      <div className="scorp-boot-glitch-noise scorp-boot-glitch-noise--intro" aria-hidden />
      <div
        className="scorp-boot-glitch-chroma scorp-boot-glitch-chroma--r scorp-boot-glitch-chroma--intro"
        aria-hidden
      />
      <div
        className="scorp-boot-glitch-chroma scorp-boot-glitch-chroma--b scorp-boot-glitch-chroma--intro"
        aria-hidden
      />
      <div className="scorp-boot-glitch-overlay scorp-boot-glitch-overlay--intro" aria-hidden />
    </>
  );
}
