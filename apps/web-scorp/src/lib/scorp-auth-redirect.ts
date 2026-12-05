import { resolveHost } from "@khalandras/site/hosts";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";

/** Limite les retours post-login au host scorp. */
export function isScorpAuthRedirect(url: string, baseUrl?: string): string {
  const base = (baseUrl ?? scorpAuthBaseUrl()).replace(/\/$/, "");
  try {
    const target = url.startsWith("http") ? new URL(url) : new URL(url, base);
    if (resolveHost(target.hostname) === "scorp") {
      return target.toString();
    }
    if (target.origin === new URL(base).origin) {
      return target.toString();
    }
  } catch {
    // URL invalide
  }

  if (url.startsWith("/")) {
    return new URL(url, base).toString();
  }

  return new URL("/portal", base).toString();
}
