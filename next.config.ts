import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone is for the Docker image, which then needs no node_modules.
  // Vercel builds with its own output pipeline, so leave it alone there.
  output: process.env.VERCEL ? undefined : "standalone",
  // unpdf is CJS-heavy; keep it out of the bundler.
  serverExternalPackages: ["unpdf"],
  // The sandbox preview is served from https://{port}-{sandboxId}.e2b.app
  allowedDevOrigins: ["*.e2b.app", "*.app.github.dev", "localhost", "127.0.0.1"],
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
