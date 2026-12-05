import type { NextConfig } from "next";

/** Identifiant de deploiement pour la protection anti-skew (Server Actions). */
export function resolveNextDeploymentId(): string {
  return (
    process.env.NEXT_DEPLOYMENT_ID?.trim() ||
    process.env.GITHUB_SHA?.trim() ||
    process.env.GIT_COMMIT?.trim() ||
    "development"
  );
}

export function withDeploymentSkewProtection(config: NextConfig): NextConfig {
  const deploymentId = resolveNextDeploymentId();
  const env = {
    ...(typeof config.env === "object" && config.env ? config.env : {}),
    NEXT_PUBLIC_APP_BUILD_ID: deploymentId,
  };
  return {
    ...config,
    env,
    deploymentId,
    generateBuildId: async () => deploymentId,
  };
}
