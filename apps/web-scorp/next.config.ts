import type { NextConfig } from "next";
import path from "node:path";
import { withDeploymentSkewProtection } from "@khalandras/site";

const nextConfig: NextConfig = withDeploymentSkewProtection({
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  async redirects() {
    return [
      {
        source: "/api/kingston/media/:path*",
        destination: "/api/scorp/media/:path*",
        permanent: true,
      },
      {
        source: "/api/seocorp/media/:path*",
        destination: "/api/scorp/media/:path*",
        permanent: true,
      },
      {
        source: "/api/scorp-media/:path*",
        destination: "/api/scorp/media/:path*",
        permanent: true,
      },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
    viewTransition: true,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/**" },
    ],
  },
});

export default nextConfig;
