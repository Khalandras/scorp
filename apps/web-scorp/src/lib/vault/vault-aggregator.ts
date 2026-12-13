import { VaultAnchorType, scorpDb } from "@khalandras/db-scorp";

export type VaultItem = {
  id: string;
  kind: string;
  title: string;
  createdAt: string;
  jpegUrl: string | null;
  sourceType: string;
  sourceId: string;
};

export async function listVaultItems(anchorType: VaultAnchorType, anchorId: string): Promise<VaultItem[]> {
  const indexed = await scorpDb.vaultIndex.findMany({
    where: { anchorType, anchorId },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  if (indexed.length > 0) {
    return indexed.map((r) => ({
      id: r.id,
      kind: r.documentKind,
      title: r.title,
      createdAt: r.createdAt.toISOString(),
      jpegUrl: r.jpegUrl,
      sourceType: r.documentKind,
      sourceId: r.sourceId,
    }));
  }

  const items: VaultItem[] = [];

  if (anchorType === VaultAnchorType.CLIENT_RECORD) {
    const matters = await scorpDb.matter.findMany({
      where: { clientRecordId: anchorId },
      select: { id: true },
      take: 20,
    });
    for (const m of matters) {
      const exports = await scorpDb.matterExport.findMany({
        where: { matterId: m.id },
        orderBy: { createdAt: "desc" },
        take: 10,
      });
      for (const ex of exports) {
        const segment =
          ex.kind === "PLEA_OFFER" ? "plea-offer" : ex.kind === "SUMMONS" ? "summons" : ex.kind === "EVIDENCE_ROLL" ? "evidence-roll" : "audience-kit";
        items.push({
          id: ex.id,
          kind: ex.kind,
          title: `${ex.kind} · dossier`,
          createdAt: ex.createdAt.toISOString(),
          jpegUrl: `/api/portal/matters/${m.id}/${segment}/${ex.id}/jpeg`,
          sourceType: "matter_export",
          sourceId: ex.id,
        });
      }
    }
  }

  if (anchorType === VaultAnchorType.ORG) {
    const engagements = await scorpDb.clientEngagement.findMany({
      where: { organizationId: anchorId },
      select: { id: true, title: true, finalizedAt: true },
      take: 30,
    });
    for (const e of engagements) {
      items.push({
        id: e.id,
        kind: "mandat",
        title: e.title,
        createdAt: (e.finalizedAt ?? new Date()).toISOString(),
        jpegUrl: `/api/portal/engagements/${e.id}/mandat.jpg`,
        sourceType: "engagement",
        sourceId: e.id,
      });
    }
  }

  if (anchorType === VaultAnchorType.MATTER) {
    const exports = await scorpDb.matterExport.findMany({
      where: { matterId: anchorId },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    for (const ex of exports) {
      const segment =
        ex.kind === "PLEA_OFFER"
          ? "plea-offer"
          : ex.kind === "SUMMONS"
            ? "summons"
            : ex.kind === "EVIDENCE_ROLL"
              ? "evidence-roll"
              : "audience-kit";
      items.push({
        id: ex.id,
        kind: ex.kind,
        title: ex.kind,
        createdAt: ex.createdAt.toISOString(),
        jpegUrl: `/api/portal/matters/${anchorId}/${segment}/${ex.id}/jpeg`,
        sourceType: "matter_export",
        sourceId: ex.id,
      });
    }
  }

  return items;
}