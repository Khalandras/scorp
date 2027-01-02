const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const DATE_PART = /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/;

/** Retire du titre le nom du client et la date, déjà affichés à part sur la carte. */
export function shortMatterTitle(title: string, clientName: string | null): string {
  const client = clientName ? normalize(clientName) : null;
  const kept = title
    .split(" · ")
    .map((part) => part.trim())
    .filter((part) => part && !DATE_PART.test(part) && normalize(part) !== client);
  return kept.length > 0 ? kept.join(" · ") : title;
}
