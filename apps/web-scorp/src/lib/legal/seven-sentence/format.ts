export function formatFine(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} $`;
}

export function formatCustodyMinutes(minutes: number): string {
  if (minutes <= 0) return "0h00";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h${m.toString().padStart(2, "0")}`;
}