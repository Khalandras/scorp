import { listSectors } from "@/lib/contracts/grille";

export type B2bSectorOption = { id: string; labelFr: string };

export function safeListSectorsForB2b(): B2bSectorOption[] {
  try {
    return listSectors().map((s) => ({ id: s.id, labelFr: s.labelFr }));
  } catch (err) {
    console.error("[b2b] lecture grille secteurs impossible", err);
    return [];
  }
}