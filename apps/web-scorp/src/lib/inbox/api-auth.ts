import { auth } from "@/auth";
import { isInboxStaff } from "@/lib/inbox/inbox-access";
import { scorpDb } from "@khalandras/db-scorp";
import { NextResponse } from "next/server";

export async function getInboxApiUser() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  return { user };
}

export async function requireInboxStaffApiUser() {
  const result = await getInboxApiUser();
  if ("error" in result) return result;
  if (!isInboxStaff(result.user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return result;
}