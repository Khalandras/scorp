import type { NextRequest } from "next/server";
import { decodeScorpSessionJwt } from "@/lib/portal/scorp-session-jwt";
import { carriedScorpSessRaw, pickScorpAuthPayload } from "@/lib/portal/scorp-sess-carried";

export { carriedScorpSessRaw, pickScorpAuthPayload };

export async function decodeCarriedScorpAuthPayload(
  request: NextRequest | Request,
  formData?: FormData | null,
): Promise<Record<string, unknown> | null> {
  const raw = carriedScorpSessRaw(request, formData);
  if (!raw) return null;
  const payload = await decodeScorpSessionJwt(raw, request);
  if (!payload?.sub) return null;
  return payload;
}