import type { SiteHost } from "@khalandras/site/hosts";
import { NextResponse } from "next/server";
import { getServerBuildId } from "./build-id";
import { getDeployedAt } from "./deployed-at";

export function createVersionRouteHandler(siteHost: SiteHost) {
  return function GET() {
    const buildId = getServerBuildId();
    return NextResponse.json(
      {
        buildId,
        product: siteHost,
        deployedAt: getDeployedAt(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0, must-revalidate",
          Pragma: "no-cache",
        },
      },
    );
  };
}