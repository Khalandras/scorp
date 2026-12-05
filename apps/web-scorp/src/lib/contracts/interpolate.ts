type VarRoot = Record<string, unknown>;

export function interpolateTemplate(template: string, vars: VarRoot): string {
  return template.replace(/\{\{([^}]+)\}\}/g, (_, rawKey: string) => {
    const key = rawKey.trim();
    const value = resolveDotPath(vars, key);
    if (value === undefined || value === null) return "";
    return String(value);
  });
}

function resolveDotPath(root: VarRoot, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = root;
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function evaluateWhen(expression: string | undefined, vars: VarRoot): boolean {
  if (!expression?.trim()) return true;
  const expr = expression.trim();
  const eq = expr.match(/^(.+?)==(.+)$/);
  if (eq) {
    const left = resolveDotPath(vars, eq[1].trim());
    const right = eq[2].trim();
    if (right === "true") return left === true;
    if (right === "false") return left === false;
    return String(left ?? "") === right;
  }
  return Boolean(resolveDotPath(vars, expr));
}