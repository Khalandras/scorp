"use client";

import { useEffect, useState } from "react";
import type { LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";

const defaultNodes: Record<LedgerNodeKind, string> = {
  person: "#e8c56a",
  vehicle: "#6eb5d9",
  group: "#b48ede",
  place: "#5ec9a8",
  matter: "#f0a86a",
};

const defaultLinks: Record<LedgerLinkKind, string> = {
  owns: "#e8c56a",
  member_of: "#b48ede",
  matter_link: "#f0a86a",
  co_sighting: "#5ec9a8",
};

export function useLedgerGraphPalette() {
  const [palette, setPalette] = useState({
    nodes: defaultNodes,
    links: defaultLinks,
  });

  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;

    setPalette({
      nodes: {
        person: read("--ledger-node-person", defaultNodes.person),
        vehicle: read("--ledger-node-vehicle", defaultNodes.vehicle),
        group: read("--ledger-node-group", defaultNodes.group),
        place: read("--ledger-node-place", defaultNodes.place),
        matter: read("--ledger-node-matter", defaultNodes.matter),
      },
      links: {
        owns: read("--ledger-link-owns", defaultLinks.owns),
        member_of: read("--ledger-link-member_of", defaultLinks.member_of),
        matter_link: read("--ledger-link-matter_link", defaultLinks.matter_link),
        co_sighting: read("--ledger-link-co_sighting", defaultLinks.co_sighting),
      },
    });
  }, []);

  return palette;
}