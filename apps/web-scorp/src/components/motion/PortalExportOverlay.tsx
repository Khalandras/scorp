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

const EXPORT_STEPS = ["Préparation", "Gravure", "Sceau"] as const;

function ExportOverlayPanel({ label }: { label: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    setStep(0);
    const a = window.setTimeout(() => setStep(1), 450);
    const b = window.setTimeout(() => setStep(2), 1100);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [label]);

  return (
    <div className="portal-boot-progress mx-4 w-full max-w-xs text-center">
      <p className="font-portal-mono mb-3 text-xs text-[var(--scorp-gold)]">{label}</p>
      <p className="mb-4 text-[10px] text-[var(--scorp-muted)]">{EXPORT_STEPS[step]}</p>
      <motion.svg
        viewBox="0 0 64 64"
        className="mx-auto h-16 w-16"
        aria-hidden
        initial={{ opacity: 0.35, rotate: -90 }}
        animate={{ opacity: step >= 2 ? 1 : 0.7, rotate: step >= 2 ? 0 : -45 }}
        transition={{ duration: 0.8, ease: PORTAL_EASE }}
      >
        <circle cx="32" cy="32" r="28" fill="none" stroke="var(--scorp-gold)" strokeWidth="2" />
      </motion.svg>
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
            className="portal-export-overlay fixed inset-0 z-[110] flex items-center justify-center bg-black/55"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE }}
            aria-busy
            aria-live="polite"
            role="status"
          >
            <ExportOverlayPanel label={label} />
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

/** Overlay local (hors provider) pour écrans client isolés. */
export function PortalExportOverlay({ open, label }: { open: boolean; label: string }) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="export-overlay-inline"
          className="portal-export-overlay absolute inset-0 z-[110] flex items-center justify-center bg-black/55"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE }}
          aria-busy
          aria-live="polite"
          role="status"
        >
          <ExportOverlayPanel label={label} />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}