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

type ToastItem = { id: string; message: string; tone: "default" | "success" | "error" };

type ToastApi = {
  toast: (message: string, opts?: { tone?: ToastItem["tone"] }) => void;
  success: (message: string) => void;
  error: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const MAX_TOASTS = 3;
const TOAST_MS = 3200;

export function ScorpToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, tone: ToastItem["tone"] = "default") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setItems((prev) => [...prev.slice(-(MAX_TOASTS - 1)), { id, message, tone }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, TOAST_MS);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      toast: (message, opts) => push(message, opts?.tone ?? "default"),
      success: (message) => push(message, "success"),
      error: (message) => push(message, "error"),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[120] flex max-w-sm flex-col gap-2"
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout">
          {items.map((t) => (
            <motion.div
              key={t.id}
              role="status"
              initial={{ opacity: 0, x: 24, y: 8 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: PORTAL_DURATION_BASE, ease: PORTAL_EASE }}
              className={`pointer-events-auto border px-3 py-2 text-xs text-white shadow-lg ${
                t.tone === "error"
                  ? "border-red-500/50 bg-black/90"
                  : t.tone === "success"
                    ? "border-green-500/40 bg-black/90"
                    : "border-[color-mix(in_srgb,var(--scorp-gold)_45%,transparent)] bg-black/90"
              }`}
            >
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useScorpToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
      success: () => {},
      error: () => {},
    };
  }
  return ctx;
}