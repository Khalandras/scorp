import Link from "next/link";
import type { AssignmentRole } from "@khalandras/db-scorp";
import { assignmentRoleLabel } from "@/lib/matter-labels";

type Actor = {
  role: AssignmentRole;
  name: string;
  userId: string;
};

export function MatterActorsBar({
  clientName,
  clientId,
  actors,
}: {
  clientName: string | null;
  clientId: string | null;
  actors: Actor[];
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--scorp-muted)]">
      {clientId ? (
        <Link href={`/portal/clients/${clientId}`} className="rounded border border-[var(--scorp-border)] px-2 py-1 scorp-link">
          Client · {clientName ?? "Fiche"}
        </Link>
      ) : null}
      {actors.map((a) => (
        <span key={a.userId} className="rounded border border-[var(--scorp-border)] px-2 py-1 text-white/90">
          {assignmentRoleLabel[a.role]} · {a.name}
        </span>
      ))}
    </div>
  );
}