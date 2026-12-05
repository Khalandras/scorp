import type { Prisma } from "@khalandras/db-scorp";

const MATTER_NUMBER_RE = /^SCORP-\d{4}-\d{4}$/;

export function isValidMatterNumber(n: string): boolean {
  return MATTER_NUMBER_RE.test(n.trim());
}

export function randomMatterNumber(forYear?: number): string {
  const year = forYear ?? new Date().getFullYear();
  const n = Math.floor(Math.random() * 9000) + 1000;
  return `SCORP-${year}-${n}`;
}

export async function allocateMatterNumber(
  tx: Pick<Prisma.TransactionClient, "matter">,
  openedAt: Date = new Date(),
): Promise<string> {
  const year = openedAt.getFullYear();
  for (let i = 0; i < 40; i++) {
    const candidate = randomMatterNumber(year);
    const exists = await tx.matter.findUnique({ where: { number: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  throw new Error("matter_number_exhausted");
}