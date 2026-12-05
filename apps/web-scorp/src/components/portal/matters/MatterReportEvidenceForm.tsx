"use client";

import { uploadPoliceReportEvidence } from "@/app/actions";

export function MatterReportEvidenceForm({
  matterId,
  reportId,
}: {
  matterId: string;
  reportId: string;
}) {
  return (
    <form
      action={uploadPoliceReportEvidence.bind(null, matterId, reportId)}
      className="mt-4 flex flex-wrap items-end gap-2 border-t border-[var(--scorp-border)] pt-4 text-sm"
    >
      <label className="flex flex-col gap-1">
        <span className="text-xs text-[var(--scorp-muted)]">Preuve (image)</span>
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required />
      </label>
      <select name="side" className="text-sm">
        <option value="CHARGE">À charge</option>
        <option value="DEFENSE">Défense</option>
      </select>
      <input name="caption" placeholder="Légende" className="min-w-[8rem] flex-1 text-sm" />
      <button type="submit" className="scorp-link text-xs">
        Ajouter
      </button>
    </form>
  );
}
