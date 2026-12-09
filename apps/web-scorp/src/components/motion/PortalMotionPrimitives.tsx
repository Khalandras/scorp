"use client";

import { MotionConfig, motion, useMotionValueEvent, useSpring, type HTMLMotionProps } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import {
  PORTAL_DURATION_BASE,
  PORTAL_DURATION_FAST,
  PORTAL_EASE,
  PORTAL_LAYOUT_ID_NAV,
} from "@/components/motion/portal-motion-tokens";
import { ScorpToastProvider } from "@/components/motion/ScorpToastProvider";
import { PortalExportOverlayProvider } from "@/components/motion/PortalExportOverlay";

export { useScorpToast } from "@/components/motion/ScorpToastProvider";
export { usePortalExportOverlay } from "@/components/motion/PortalExportOverlay";
export { PORTAL_LAYOUT_ID_NAV };

export function PortalMotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: PORTAL_EASE, duration: PORTAL_DURATION_BASE }}>
      <ScorpToastProvider>
        <PortalExportOverlayProvider>{children}</PortalExportOverlayProvider>
      </ScorpToastProvider>
    </MotionConfig>
  );
}

export function PortalViewTransition({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: PORTAL_DURATION_FAST }}
    >
      {children}
    </motion.div>
  );
}

export function PortalNavPill({ layoutId = PORTAL_LAYOUT_ID_NAV }: { layoutId?: string }) {
  return (
    <motion.span
      layoutId={layoutId}
      className="pointer-events-none absolute inset-0 rounded border border-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--portal-cyber-accent)_8%,transparent)]"
      transition={{ duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE }}
      aria-hidden
    />
  );
}

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.02 },
  },
};

const staggerItem = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE } },
};

export function PortalStaggerGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} variants={staggerContainer} initial="hidden" animate="show">
      {children}
    </motion.div>
  );
}

export function PortalStaggerItem({
  children,
  className,
  ...rest
}: HTMLMotionProps<"div"> & { children: ReactNode }) {
  return (
    <motion.div className={className} variants={staggerItem} {...rest}>
      {children}
    </motion.div>
  );
}

export function PortalAnimatedNumber({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 120, damping: 20, mass: 0.6 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useMotionValueEvent(spring, "change", (v) => setDisplay(Math.round(v)));

  return <span className="tabular-nums">{display}</span>;
}

export function PortalPulseDot({ active }: { active?: boolean }) {
  if (!active) return null;
  return (
    <span className="relative ml-1 inline-flex h-2 w-2 shrink-0">
      <span className="portal-nav-badge-pulse absolute inline-flex h-full w-full rounded-full bg-[var(--scorp-gold)] opacity-70" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--scorp-gold)]" />
    </span>
  );
}