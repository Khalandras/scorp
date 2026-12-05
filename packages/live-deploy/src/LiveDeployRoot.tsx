"use client";

import type { SiteHost } from "@khalandras/site/hosts";
import { LiveDeployBanner } from "./LiveDeployBanner";
import { useLiveDeployCheck } from "./use-live-deploy-check";

export type LiveDeployRootProps = {
  siteHost: SiteHost;
  bootBuildId?: string;
  enabled?: boolean;
};

export function LiveDeployRoot({
  siteHost,
  bootBuildId = process.env.NEXT_PUBLIC_APP_BUILD_ID,
  enabled = process.env.NODE_ENV === "production",
}: LiveDeployRootProps) {
  const effectiveBoot =
    bootBuildId && bootBuildId !== "development" ? bootBuildId : undefined;
  const effectiveEnabled = enabled && Boolean(effectiveBoot);

  const { updateAvailable, snooze, chunkStale } = useLiveDeployCheck(
    effectiveBoot,
    effectiveEnabled,
  );

  if (!effectiveEnabled) return null;

  return (
    <LiveDeployBanner
      siteHost={siteHost}
      visible={updateAvailable}
      chunkStale={chunkStale}
      onSnooze={snooze}
    />
  );
}