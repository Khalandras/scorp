import { adminBadgeClass, type AdminBadgeTone } from "@/lib/admin/admin-labels";

export function AdminStatusBadge({ label, tone }: { label: string; tone: AdminBadgeTone }) {
  return (
    <span
      className={`font-portal-mono inline-block rounded border px-2 py-0.5 text-[10px] uppercase tracking-wider ${adminBadgeClass(tone)}`}
    >
      {label}
    </span>
  );
}