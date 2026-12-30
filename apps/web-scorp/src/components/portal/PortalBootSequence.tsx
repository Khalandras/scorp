"use client";

import { useEffect, useState } from "react";
import { facadePortalBoot } from "@/content/facade";
import {
  hasPortalBootPlayed,
  markPortalBootPlayed,
  PORTAL_BOOT_MS,
} from "@/lib/portal-intro";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function PortalBootSequence({ skip = false }: { skip?: boolean }) {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [showGlitch, setShowGlitch] = useState(false);

  useEffect(() => {
    if (skip) {
      markPortalBootPlayed();
      return;
    }
    if (hasPortalBootPlayed()) return;

    if (reduce) {
      markPortalBootPlayed();
      const t = window.setTimeout(() => setVisible(false), 280);
      setVisible(true);
      return () => window.clearTimeout(t);
    }

    setVisible(true);
    const glitchAt = window.setTimeout(() => setShowGlitch(true), PORTAL_BOOT_MS.sweepDelay);
    const hideAt = window.setTimeout(() => {
      markPortalBootPlayed();
      setVisible(false);
      setShowGlitch(false);
    }, PORTAL_BOOT_MS.total);

    return () => {
      window.clearTimeout(glitchAt);
      window.clearTimeout(hideAt);
    };
  }, [reduce, skip]);

  if (!visible) return null;

  if (reduce) {
    return (
      <div className="portal-boot-overlay" role="status" aria-live="polite">
        <p className="portal-boot-terminal text-[var(--scorp-text)]">{facadePortalBoot.reducedMotionLine}</p>
      </div>
    );
  }

  return (
    <>
      {showGlitch ? (
        <div className="portal-boot-glitch pointer-events-none fixed inset-0 z-[62]" aria-hidden>
          <div className="scorp-boot-glitch-noise" />
          <div className="scorp-boot-glitch-chroma scorp-boot-glitch-chroma--r" />
          <div className="scorp-boot-glitch-chroma scorp-boot-glitch-chroma--b" />
          <div className="scorp-boot-glitch-overlay" />
        </div>
      ) : null}
      <div className="portal-boot-sweep pointer-events-none" aria-hidden />
      <div className="portal-boot-overlay pointer-events-none" role="status" aria-live="polite">
        <div className="portal-boot-terminal">
          {facadePortalBoot.bootLines.map((line, i) => (
            <p
              key={line}
              className="portal-boot-line"
              style={{ animationDelay: `${i * PORTAL_BOOT_MS.lineStagger}ms` }}
            >
              {line}
            </p>
          ))}
          <div className="portal-boot-progress" aria-hidden>
            <span />
          </div>
          <p className="sr-only">{facadePortalBoot.completeAnnouncement}</p>
        </div>
      </div>
    </>
  );
}