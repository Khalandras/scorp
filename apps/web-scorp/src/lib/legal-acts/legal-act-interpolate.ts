/** Remplace {{key}} et blocs {{#module_x}}...{{/module_x}} */

export function interpolateLegalActTemplate(
  body: string,
  vars: Record<string, string>,
  modules: Record<string, boolean>,
): string {
  let out = body.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");

  out = out.replace(/\{\{#module_(\w+)\}\}([\s\S]*?)\{\{\/module_\1\}\}/g, (_m, mod: string, inner: string) =>
    modules[mod] ? interpolateLegalActTemplate(inner, vars, modules) : "",
  );

  out = out.replace(/\{\{\^module_(\w+)\}\}([\s\S]*?)\{\{\/module_\1\}\}/g, (_m, mod: string, inner: string) =>
    !modules[mod] ? interpolateLegalActTemplate(inner, vars, modules) : "",
  );

  return out;
}