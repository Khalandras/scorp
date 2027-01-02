import { assignMatterUser, removeMatterAssignment } from "@/app/actions";
import { assignmentRoleLabel } from "@/lib/matter-labels";
import { AssignmentRole } from "@khalandras/db-scorp";

type StaffOption = { id: string; label: string };

type Assignment = {
  id: string;
  role: AssignmentRole;
  user: { id: string; profile: { displayName: string } | null; discordUsername: string };
};

type Props = {
  matterId: string;
  assignments: Assignment[];
  staffOptions: StaffOption[];
  canManage: boolean;
};

export function MatterTeamPanel({ matterId, assignments, staffOptions, canManage }: Props) {
  return (
    <section className="scorp-card mt-4 p-6">
      <h2 className="text-lg text-[var(--scorp-gold)]">Équipe</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {assignments.map((a) => {
          const name = a.user.profile?.displayName ?? a.user.discordUsername;
          return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-white">
                {name}{" "}
                <span className="text-[var(--scorp-muted)]">({assignmentRoleLabel[a.role]})</span>
              </span>
              {canManage && a.role !== AssignmentRole.LEAD ? (
                <form action={removeMatterAssignment.bind(null, matterId)}>
                  <input type="hidden" name="assignmentId" value={a.id} />
                  <button type="submit" className="text-xs text-[var(--scorp-muted)] hover:text-white">
                    Retirer
                  </button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>

      {canManage ? (
        <form action={assignMatterUser.bind(null, matterId)} className="mt-4 flex flex-wrap gap-2 text-sm">
          <select name="userId" required className="min-w-[180px]">
            <option value="">Collaborateur</option>
            {staffOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <select name="role" defaultValue="ASSOCIATE" className="w-auto">
            <option value="LEAD">Avocat référent</option>
            <option value="ASSOCIATE">Associé</option>
            <option value="REVIEWER">Relecteur</option>
          </select>
          <button type="submit" className="rounded bg-[var(--scorp-gold)] px-3 py-1 text-xs text-black">
            Ajouter
          </button>
        </form>
      ) : null}
    </section>
  );
}
