"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PORTAL_DURATION_BASE, PORTAL_EASE } from "@/components/motion/portal-motion-tokens";

type ExportOverlayApi = {
  show: (label: string) => void;
  hide: () => void;
  busy: boolean;
};

const ExportOverlayContext = createContext<ExportOverlayApi | null>(null);

const DEFAULT_STEPS = ["Sauvegarde", "Raster", "Archivage"] as const;

function ExportOverlayPanel({
  label,
  subtitle,
  steps,
}: {
  label: string;
  subtitle?: string;
  steps: readonly string[];
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    setStep(0);
    const a = window.setTimeout(() => setStep(1), 500);
    const b = window.setTimeout(() => setStep(2), 1400);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [label]);

  return (
    <div className="portal-boot-progress mx-4 w-full max-w-md rounded-lg border border-[var(--scorp-gold)]/35 bg-[color-mix(in_srgb,#0a0c10_92%,transparent)] px-6 py-5 text-center shadow-lg">
      <p className="font-portal-mono text-sm text-[var(--scorp-gold)]">{label}</p>
      {subtitle ? <p className="mt-2 text-xs leading-relaxed text-[var(--scorp-muted)]">{subtitle}</p> : null}
      <p className="mt-4 text-[11px] uppercase tracking-wide text-white/80">{steps[step] ?? steps[steps.length - 1]}</p>
      <motion.div
        className="mx-auto mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded bg-white/10"
        aria-hidden
      >
        <motion.div
          className="h-full bg-[var(--scorp-gold)]"
          initial={{ width: "8%" }}
          animate={{ width: step >= 2 ? "100%" : step >= 1 ? "58%" : "22%" }}
          transition={{ duration: 0.55, ease: PORTAL_EASE }}
        />
      </motion.div>
    </div>
  );
}

export function PortalExportOverlayProvider({ children }: { children: ReactNode }) {
  const [label, setLabel] = useState<string | null>(null);

  const show = useCallback((next: string) => setLabel(next), []);
  const hide = useCallback(() => setLabel(null), []);

  const api = useMemo(
    () => ({
      show,
      hide,
      busy: label !== null,
    }),
    [show, hide, label],
  );

  return (
    <ExportOverlayContext.Provider value={api}>
      {children}
      <AnimatePresence>
        {label ? (
          <motion.div
            key="export-overlay"
            className="portal-export-overlay fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE }}
            aria-busy
            aria-live="polite"
            role="status"
          >
            <ExportOverlayPanel
              label={label}
              subtitle="Comptez 15 à 45 secondes selon la longueur du document."
              steps={DEFAULT_STEPS}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </ExportOverlayContext.Provider>
  );
}

export function usePortalExportOverlay(): ExportOverlayApi {
  const ctx = useContext(ExportOverlayContext);
  if (!ctx) {
    return { show: () => {}, hide: () => {}, busy: false };
  }
  return ctx;
}

export type PortalExportOverlayProps = {
  open: boolean;
  label: string;
  subtitle?: string;
  steps?: readonly string[];
  /** Overlay plein viewport (sinon positionné sur le parent `relative`). */
  fullViewport?: boolean;
};

/** Overlay local (hors provider) pour écrans client isolés. */
export function PortalExportOverlay({
  open,
  label,
  subtitle = "Comptez 15 à 45 secondes selon la longueur du document.",
  steps = DEFAULT_STEPS,
  fullViewport = false,
}: PortalExportOverlayProps) {
  const positionClass = fullViewport
    ? "fixed inset-0"
    : "absolute inset-0 rounded-[inherit]";

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="export-overlay-inline"
          className={`portal-export-overlay ${positionClass} z-[110] flex items-center justify-center bg-black/65 backdrop-blur-[2px]`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE }}
          aria-busy
          aria-live="polite"
          role="status"
        >
          <ExportOverlayPanel label={label} subtitle={subtitle} steps={steps} />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}