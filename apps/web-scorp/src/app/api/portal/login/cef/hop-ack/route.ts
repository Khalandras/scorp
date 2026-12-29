const ALLOWED_STEPS = new Set(["init", "replace", "fallback-href", "fallback-form", "stuck"]);

/** Sonde légère : le hop CEF a bien exécuté du JS (logs host / Nginx). */
export async function GET(request: Request) {
  const stepRaw = new URL(request.url).searchParams.get("step")?.trim() ?? "unknown";
  const step = ALLOWED_STEPS.has(stepRaw) ? stepRaw : "unknown";
  const ua = request.headers.get("user-agent")?.slice(0, 120) ?? "-";
  console.info(`[cef-hop-ack] step=${step} ua=${ua}`);
  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}