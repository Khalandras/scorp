"use client";

import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

export type PortalSuggestItem = { id: string; displayName: string; legalName?: string };

type Options = {
  endpoint: string;
  query: string;
  minChars?: number;
  debounceMs?: number;
  enabled?: boolean;
  scope?: string;
};

export function usePortalSuggest({
  endpoint,
  query,
  minChars = 2,
  debounceMs = 200,
  enabled = true,
  scope,
}: Options): { items: PortalSuggestItem[]; loading: boolean } {
  const trimmed = query.trim();
  const debouncedQ = useDebouncedValue(trimmed, debounceMs);
  const [items, setItems] = useState<PortalSuggestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    if (!enabled || debouncedQ.length < minChars) {
      setItems([]);
      setLoading(false);
      return;
    }

    const seq = ++seqRef.current;
    const controller = new AbortController();
    setLoading(true);

    const params = new URLSearchParams({ q: debouncedQ });
    if (scope) params.set("scope", scope);

    void fetch(`${endpoint}?${params.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: PortalSuggestItem[] }) => {
        if (seq !== seqRef.current) return;
        setItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (seq !== seqRef.current) return;
        setItems([]);
      })
      .finally(() => {
        if (seq === seqRef.current) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [debouncedQ, endpoint, enabled, scope, minChars]);

  return { items, loading };
}