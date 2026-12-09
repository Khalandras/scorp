import { NextResponse } from "next/server";
import { POST as createEmployerOrgPost } from "@/app/api/portal/employer-orgs/route";

export async function POST(request: Request) {
  return createEmployerOrgPost(request);
}