"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const LOAD_TIMEOUT_MS = 15_000;

export function JpegPreviewFrame({ src, alt }: { src: string; alt?: string }) {
  const [readySrc, setReadySrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setReadySrc(null);
    setFailed(false);

    const img = new Image();
    const timeoutId = window.setTimeout(() => {
      if (!cancelled) setFailed(true);
    }, LOAD_TIMEOUT_MS);

    const fail = () => {
      if (!cancelled) setFailed(true);
    };
    img.onerror = fail;

    img.src = src;
    void img.decode().then(() => {
      if (!cancelled) {
        window.clearTimeout(timeoutId);
        setReadySrc(src);
      }
    }, fail);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [src]);

  return (
    <div className="portal-jpeg-sheet-frame flex items-center justify-center overflow-auto">
      <AnimatePresence mode="wait">
        {failed ? (
          <motion.p
            key="error"
            className="max-w-sm px-4 text-center text-xs text-[var(--scorp-muted)]"
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
          >
            Planche inaccessible. Rechargez ou régénérez le JPEG.
          </motion.p>
        ) : readySrc ? (
          <motion.img
            key={readySrc}
            src={readySrc}
            alt={alt ?? ""}
            className="max-h-[80vh] w-auto object-contain"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
          />
        ) : (
          <motion.p
            key="loading"
            className="text-xs text-[var(--scorp-muted)]"
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
          >
            Chargement…
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}