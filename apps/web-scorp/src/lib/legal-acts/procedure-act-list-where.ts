import type { Prisma } from "@khalandras/db-scorp";
import { canViewAllMatters, type MatterAccessUser } from "@/lib/matter-access";

export function buildProcedureActListWhere(
  user: MatterAccessUser,
  opts?: {
    matterId?: string;
    clientRecordId?: string;
    unassigned?: boolean;
    templateKey?: string;
    createdByUserId?: string;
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
  if (opts?.matterId) {
    clauses.push({ matterId: opts.matterId });
  }
  if (opts?.clientRecordId) {
    clauses.push({ clientRecordId: opts.clientRecordId });
  }
  if (opts?.templateKey) {
    clauses.push({ templateKey: opts.templateKey });
  }

  if (clauses.length === 0) return {};
  if (clauses.length === 1) return clauses[0]!;
  return { AND: clauses };
}