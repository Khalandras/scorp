import { NextResponse } from "next/server";
import { b2bClientErrorMessage } from "@/lib/b2b/b2b-client-errors";

export function b2bErrorResponse(code: string, status = 400) {
  return NextResponse.json(
    { error: code, messageFr: b2bClientErrorMessage(code) },
    { status: code === "forbidden" ? 403 : status },
  );
}