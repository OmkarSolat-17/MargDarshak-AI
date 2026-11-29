import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle, so the Docker image needs no node_modules.
  output: "standalone",
  // unpdf is CJS-heavy; keep it out of the bundler.
  serverExternalPackages: ["unpdf"],
  // The sandbox preview is served from https://{port}-{sandboxId}.e2b.app
  allowedDevOrigins: ["*.e2b.app", "*.app.github.dev", "localhost", "127.0.0.1"],
  // The floating "N" dev-tools badge (routes / Turbopack / preferences) only
  // renders in development, but it would sit in the corner of the demo
  // recording. Off.
  devIndicators: false,
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
