import { NextResponse } from "next/server";
import { listVaultItems } from "@/lib/vault/vault-aggregator";
import { requireUser } from "@/lib/session";
import { VaultAnchorType } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  await requireUser();
  const url = new URL(request.url);
  const parentType = url.searchParams.get("parentType");
  const id = url.searchParams.get("id");
  if (!id || !parentType) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }
  const map: Record<string, VaultAnchorType> = {
    CLIENT_RECORD: VaultAnchorType.CLIENT_RECORD,
    ORG: VaultAnchorType.ORG,
    MATTER: VaultAnchorType.MATTER,
  };
  const anchorType = map[parentType];
  if (!anchorType) return NextResponse.json({ error: "invalid_type" }, { status: 400 });
  const items = await listVaultItems(anchorType, id);
  return NextResponse.json({ items });
}