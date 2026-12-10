export type RevisionDiffLine = { path: string; before: string; after: string };

function flatStringLeaves(obj: unknown, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  if (obj === null || obj === undefined) return out;
  if (typeof obj !== "object") {
    out[prefix || "value"] = String(obj);
    return out;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => {
      Object.assign(out, flatStringLeaves(v, `${prefix}[${i}]`));
    });
    return out;
  }
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") {
      Object.assign(out, flatStringLeaves(v, key));
    } else {
      out[key] = String(v ?? "");
    }
  }
  return out;
}

export function diffEngagementParamsSnapshots(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): RevisionDiffLine[] {
  const left = flatStringLeaves(a);
  const right = flatStringLeaves(b);
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  const lines: RevisionDiffLine[] = [];
  for (const path of [...keys].sort()) {
    const before = left[path] ?? "";
    const after = right[path] ?? "";
    if (before !== after) lines.push({ path, before, after });
  }
  return lines;
}