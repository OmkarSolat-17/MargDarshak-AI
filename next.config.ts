import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle, so the Docker image needs no node_modules.
  output: "standalone",
  // better-sqlite3 + unpdf are native/CJS-heavy; keep them out of the bundler.
  serverExternalPackages: ["better-sqlite3", "unpdf"],
  // The sandbox preview is served from https://{port}-{sandboxId}.e2b.app
  allowedDevOrigins: ["*.e2b.app", "*.app.github.dev", "localhost", "127.0.0.1"],
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
