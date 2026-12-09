import { NextResponse } from "next/server";
import { getOpenTimeSessionForUser } from "@/lib/matters/matter-time-sessions";
import { requireUser } from "@/lib/session";

export async function GET() {
  const { user } = await requireUser();
  const session = await getOpenTimeSessionForUser(user.id);
  return NextResponse.json({ session });
}