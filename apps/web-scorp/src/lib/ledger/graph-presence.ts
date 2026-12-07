/** Sessions actives sur le graphe (process unique ; non partagé entre workers PM2). */
const PRESENCE_TTL_MS = 12_000;
const lastSeenByUser = new Map<string, number>();

export function touchLedgerGraphPresence(userId: string): void {
  lastSeenByUser.set(userId, Date.now());
}

export function countActiveLedgerOperators(): number {
  const now = Date.now();
  let count = 0;
  for (const [userId, seenAt] of lastSeenByUser) {
    if (now - seenAt <= PRESENCE_TTL_MS) count += 1;
    else lastSeenByUser.delete(userId);
  }
  return count;
}