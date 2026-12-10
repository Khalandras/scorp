"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function JpegPreviewFrame({ src, alt }: { src: string; alt?: string }) {
  const [readySrc, setReadySrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = src;
    void img.decode().then(() => {
      if (!cancelled) setReadySrc(src);
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <div className="portal-jpeg-sheet-frame flex items-center justify-center overflow-auto">
      <AnimatePresence mode="wait">
        {readySrc ? (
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