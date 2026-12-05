import { createHash } from "node:crypto";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      out[key] = sortKeys(obj[key]);
    }
    return out;
  }
  return value;
}

export function hashEngagementParams(params: EngagementParams | Record<string, unknown>): string {
  const canonical = JSON.stringify(sortKeys(params));
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function hashPdfBuffer(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}