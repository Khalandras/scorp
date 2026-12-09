"use client";

import {
  createContext,
  useCallback,
  useContext,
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
            <div className="portal-boot-progress mx-4 w-full max-w-xs">
              <p className="font-portal-mono mb-3 text-center text-xs text-[var(--scorp-gold)]">{label}</p>
              <span />
            </div>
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
          <div className="portal-boot-progress mx-4 w-full max-w-xs">
            <p className="font-portal-mono mb-3 text-center text-xs text-[var(--scorp-gold)]">{label}</p>
            <span />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}