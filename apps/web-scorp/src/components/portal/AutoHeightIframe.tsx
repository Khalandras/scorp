"use client";

import { useCallback, useRef, useState } from "react";

export function AutoHeightIframe({
  title,
  srcDoc,
  className = "",
  sandbox,
}: {
  title: string;
  srcDoc: string;
  className?: string;
  sandbox?: string;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | undefined>();

  const syncHeight = useCallback(() => {
    const frame = ref.current;
    const doc = frame?.contentDocument;
    if (!doc?.body) return;
    const next = Math.ceil(doc.documentElement.scrollHeight || doc.body.scrollHeight);
    if (next > 0) setHeight(next);
  }, []);

  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={srcDoc}
      sandbox={sandbox}
      onLoad={syncHeight}
      style={height ? { height: `${height}px` } : undefined}
      className={`block w-full min-h-0 border-0 ${className}`}
    />
  );
}