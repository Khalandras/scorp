import { validateHostedImageBuffer, HOSTED_IMAGE_MAX_BYTES } from "@/lib/hosted-asset/validate-hosted-image";

const FETCH_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

function isPrivateIpv4(a: number, b: number, c: number, d: number): boolean {
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  void c;
  void d;
  return false;
}

/** Nom d'hôte bloqué pour fetch serveur (SSRF). */
export function isBlockedFetchHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host === "metadata.google.internal") return true;

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const parts = ipv4.slice(1, 5).map((n) => Number(n));
    if (parts.some((n) => n > 255)) return true;
    return isPrivateIpv4(parts[0], parts[1], parts[2], parts[3]);
  }

  if (host.includes(":")) {
    const h = host.toLowerCase();
    if (h === "::1" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd")) return true;
  }

  return false;
}

export function assertSafeImageUrl(raw: string): URL | { error: string } {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { error: "URL invalide." };
  }
  if (parsed.protocol !== "https:") {
    return { error: "HTTPS obligatoire." };
  }
  if (parsed.username || parsed.password) {
    return { error: "URL non autorisée." };
  }
  if (isBlockedFetchHostname(parsed.hostname)) {
    return { error: "Hôte non autorisé." };
  }
  return parsed;
}

export type FetchedHostedImage =
  | { ok: true; mimeType: string; data: Buffer; originalName: string }
  | { ok: false; error: string };

export async function fetchImageFromUrl(rawUrl: string): Promise<FetchedHostedImage> {
  const safe = assertSafeImageUrl(rawUrl);
  if ("error" in safe) {
    return { ok: false, error: safe.error };
  }

  let current = safe.toString();
  let redirects = 0;

  while (redirects <= MAX_REDIRECTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { Accept: "image/*" },
      });
    } catch {
      clearTimeout(timer);
      return { ok: false, error: "Téléchargement impossible." };
    }
    clearTimeout(timer);

    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (!loc) return { ok: false, error: "Redirection invalide." };
      redirects += 1;
      const next = assertSafeImageUrl(new URL(loc, current).toString());
      if ("error" in next) return { ok: false, error: next.error };
      current = next.toString();
      continue;
    }

    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status}.` };
    }

    const contentType = response.headers.get("content-type") ?? "application/octet-stream";
    const chunks: Uint8Array[] = [];
    let total = 0;
    const body = response.body;
    if (!body) return { ok: false, error: "Réponse vide." };

    const reader = body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > HOSTED_IMAGE_MAX_BYTES) {
            return { ok: false, error: "Image trop volumineuse (max 8 Mo)." };
          }
          chunks.push(value);
        }
      }
    } finally {
      reader.releaseLock();
    }

    const data = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    const validated = validateHostedImageBuffer(data, contentType);
    if (!validated.ok) {
      return { ok: false, error: validated.error };
    }

    const name = safe.pathname.split("/").filter(Boolean).pop() ?? safe.hostname;
    return {
      ok: true,
      mimeType: validated.mimeType,
      data: validated.data,
      originalName: name.slice(0, 200),
    };
  }

  return { ok: false, error: "Trop de redirections." };
}