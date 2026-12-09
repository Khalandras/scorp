import { addCalendarDaysIso, formatWeekLabelFr, parseWeekStart } from "@/lib/commis/commis-week";

export function formatBordereauRangeCoverageLabel(weekFrom: string, weekTo: string): string | null {
  if (!parseWeekStart(weekFrom) || !parseWeekStart(weekTo)) return null;
  if (weekFrom.localeCompare(weekTo) > 0) return null;
  const endSunday = addCalendarDaysIso(weekTo, 6);
  const startFmt = weekFrom.split("-").reverse().join("/");
  const endFmt = endSunday.split("-").reverse().join("/");
  return `Période couverte : du ${startFmt} au ${endFmt} (Europe/Paris, semaines lun.–dim.)`;
}

export function formatBordereauRangeToolbarLabel(weekFrom: string, weekTo: string): string {
  if (weekFrom === weekTo) return formatWeekLabelFr(weekFrom);
  return `${formatWeekLabelFr(weekFrom)} → ${formatWeekLabelFr(weekTo)}`;
}