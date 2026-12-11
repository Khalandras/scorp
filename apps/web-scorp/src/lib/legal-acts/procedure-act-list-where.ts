import type { Prisma } from "@khalandras/db-scorp";
import { ProcedureActStatus } from "@khalandras/db-scorp";
import { canViewAllMatters, type MatterAccessUser } from "@/lib/matter-access";

export function buildProcedureActListWhere(
  user: MatterAccessUser,
  opts?: {
    matterId?: string;
    clientRecordId?: string;
    unassigned?: boolean;
    linkedMatter?: boolean;
    templateKey?: string;
    createdByUserId?: string;
    status?: "draft" | "final";
    q?: string;
  },
): Prisma.ProcedureActWhereInput {
  const clauses: Prisma.ProcedureActWhereInput[] = [];

  const scopeByMatter = Boolean(opts?.matterId);
  if (!canViewAllMatters(user) && !scopeByMatter) {
    clauses.push({ createdByUserId: user.id });
  }

  if (opts?.unassigned) {
    clauses.push({ matterId: null });
  }
  if (opts?.linkedMatter) {
    clauses.push({ matterId: { not: null } });
  }
  if (opts?.matterId) {
    clauses.push({ matterId: opts.matterId });
  }
  if (opts?.clientRecordId) {
    clauses.push({ clientRecordId: opts.clientRecordId });
  }
  if (opts?.templateKey) {
    clauses.push({ templateKey: opts.templateKey });
  }

  if (opts?.status === "draft") {
    clauses.push({
      status: ProcedureActStatus.DRAFT,
      sheetPageCount: 0,
    });
  } else if (opts?.status === "final") {
    clauses.push({
      OR: [{ status: ProcedureActStatus.FINAL }, { sheetPageCount: { gt: 0 } }],
    });
  }

  const q = opts?.q?.trim();
  if (q) {
    clauses.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { recipientLabel: { contains: q, mode: "insensitive" } },
        {
          matter: {
            OR: [
              { number: { contains: q, mode: "insensitive" } },
              { title: { contains: q, mode: "insensitive" } },
            ],
          },
        },
        {
          clientRecord: {
            displayName: { contains: q, mode: "insensitive" },
          },
        },
      ],
    });
  }

  if (clauses.length === 0) return {};
  if (clauses.length === 1) return clauses[0]!;
  return { AND: clauses };
}