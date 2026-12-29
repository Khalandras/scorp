"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function AutoHeightIframe({
  title,
  srcDoc,
  className = "",
  sandbox,
  minHeightPx = 480,
}: {
  title: string;
  srcDoc: string;
  className?: string;
  sandbox?: string;
  minHeightPx?: number;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | undefined>();

  const syncHeight = useCallback(() => {
    const frame = ref.current;
    const doc = frame?.contentDocument;
    if (!doc?.body) return;
    const docEl = doc.documentElement;
    const next = Math.ceil(
      Math.max(docEl.scrollHeight, doc.body.scrollHeight, docEl.offsetHeight, doc.body.offsetHeight),
    );
    if (next > 0) setHeight(Math.max(next, minHeightPx));
  }, [minHeightPx]);

  useEffect(() => {
    setHeight(undefined);
  }, [srcDoc]);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;

    const run = () => syncHeight();
    const t1 = window.setTimeout(run, 40);
    const t2 = window.setTimeout(run, 250);
    const t3 = window.setTimeout(run, 900);
    const t4 = window.setTimeout(run, 2000);

    const doc = frame.contentDocument;
    let ro: ResizeObserver | undefined;
    if (doc?.documentElement) {
      ro = new ResizeObserver(run);
      ro.observe(doc.documentElement);
      if (doc.body) ro.observe(doc.body);
    }
    void doc?.fonts?.ready?.then(run);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      ro?.disconnect();
    };
  }, [srcDoc, syncHeight]);

  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={srcDoc}
      sandbox={sandbox}
      onLoad={syncHeight}
      style={{
        height: height ? `${height}px` : undefined,
        minHeight: `${minHeightPx}px`,
      }}
      className={`block w-full border-0 ${className}`}
    />
  );
}