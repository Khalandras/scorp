import { randomBytes } from "node:crypto";

export function newB2bReference(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `B2B-${stamp}-${suffix}`;
}