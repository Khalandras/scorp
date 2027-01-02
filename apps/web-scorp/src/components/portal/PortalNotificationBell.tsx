"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { facadePortalNotifications } from "@/content/facade";
import {
  PORTAL_DIRTY_CHANGE_EVENT,
  portalIsDirty,
} from "@/lib/portal/portal-dirty-hold";
import {
  PORTAL_ALERTS_REFRESH_EVENT,
  PORTAL_NAV_BADGES_EVENT,
  type PortalNavBadges,
} from "@/lib/portal/portal-nav-badges";
import type { PortalNotificationItem } from "@/lib/portal/portal-notifications-summary";

const READ_IDS_KEY = "scorp-portal-notif-read-ids";
const POLL_MS = 60_000;
const LOCAL_DIRTY_ID = "local-dirty";

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_IDS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    localStorage.setItem(READ_IDS_KEY, JSON.stringify([...ids]));
  } catch {
    /* ignore */
  }
}

export function PortalNotificationBell() {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PortalNotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [dirty, setDirty] = useState(false);
  const [panelCoords, setPanelCoords] = useState<{ top: number; right: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const refreshDirty = useCallback(() => {
    setDirty(portalIsDirty());
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/notifications-summary", { credentials: "include" });
      if (!res.ok) return;
      const body = (await res.json()) as {
        items?: PortalNotificationItem[];
        navBadges?: PortalNavBadges;
      };
      setItems(Array.isArray(body.items) ? body.items : []);
      window.dispatchEvent(new CustomEvent(PORTAL_NAV_BADGES_EVENT, { detail: body.navBadges ?? {} }));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setReadIds(loadReadIds());
    void fetchSummary();
    refreshDirty();
    const onDirty = () => refreshDirty();
    window.addEventListener(PORTAL_DIRTY_CHANGE_EVENT, onDirty);
    return () => window.removeEventListener(PORTAL_DIRTY_CHANGE_EVENT, onDirty);
  }, [fetchSummary, refreshDirty]);

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) void fetchSummary();
    };
    const id = window.setInterval(refresh, POLL_MS);
    window.addEventListener(PORTAL_ALERTS_REFRESH_EVENT, refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(PORTAL_ALERTS_REFRESH_EVENT, refresh);
    };
  }, [fetchSummary]);

  useEffect(() => {
    if (open) void fetchSummary();
  }, [open, fetchSummary]);

  const displayItems: PortalNotificationItem[] = dirty
    ? [
        {
          id: LOCAL_DIRTY_ID,
          label: facadePortalNotifications.localDirty,
        },
        ...items,
      ]
    : items;

  const unreadCount = displayItems.filter((it) => !readIds.has(it.id)).length;

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveReadIds(next);
      return next;
    });
  }, []);

  function markAllRead() {
    const next = new Set(readIds);
    for (const it of displayItems) next.add(it.id);
    setReadIds(next);
    saveReadIds(next);
  }

  const updatePanelCoords = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const panelWidth = Math.min(20 * rem, window.innerWidth - 2 * rem);
    setPanelCoords({
      top: r.bottom + 8,
      // Sur mobile, recale le panneau (20rem max) pour qu'il ne sorte pas à gauche.
      right: Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - panelWidth - 8)),
    });
  }, []);

  useEffect(() => {
    if (!open) {
      setPanelCoords(null);
      return;
    }
    updatePanelCoords();
    window.addEventListener("resize", updatePanelCoords);
    window.addEventListener("scroll", updatePanelCoords, true);
    return () => {
      window.removeEventListener("resize", updatePanelCoords);
      window.removeEventListener("scroll", updatePanelCoords, true);
    };
  }, [open, updatePanelCoords]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onPointer(e: MouseEvent) {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  const panel =
    open && panelCoords && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={facadePortalNotifications.panelTitle}
            className="portal-card fixed w-[min(20rem,calc(100vw-2rem))] p-3 shadow-lg"
            style={{
              top: panelCoords.top,
              right: panelCoords.right,
              zIndex: 200,
            }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--portal-border)] pb-2">
              <p className="text-sm font-medium text-white">{facadePortalNotifications.panelTitle}</p>
              <button
                type="button"
                className="scorp-focus-ring text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
                onClick={markAllRead}
              >
                {facadePortalNotifications.markAllRead}
              </button>
            </div>
            <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto text-sm">
              {displayItems.length === 0 ? (
                <li className="text-[var(--scorp-muted)]">{facadePortalNotifications.empty}</li>
              ) : (
                displayItems.map((it) => (
                  <li key={it.id}>
                    {it.href ? (
                      <Link
                        href={it.href}
                        className="scorp-link block text-[var(--scorp-text)]"
                        onClick={() => {
                          markRead(it.id);
                          setOpen(false);
                        }}
                      >
                        {it.label}
                      </Link>
                    ) : (
                      <span className="text-[var(--scorp-text)]">{it.label}</span>
                    )}
                  </li>
                ))
              )}
            </ul>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="scorp-focus-ring relative rounded p-1.5 text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={facadePortalNotifications.bellAria}
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 3a5 5 0 0 0-5 5v2.5c0 .9-.3 1.8-.9 2.5L5 15.5h14l-1.1-2.5c-.6-.7-.9-1.6-.9-2.5V8a5 5 0 0 0-5-5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M10 18a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        {unreadCount > 0 ? (
          <span className="font-portal-mono absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-emerald-700 px-1 text-[9px] tabular-nums text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>
      {panel}
    </div>
  );
}