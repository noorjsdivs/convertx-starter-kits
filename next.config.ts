import type { NextConfig } from "next";

/**
 * ConvertX ships as a Tauri desktop app, so Next.js is used purely as a
 * static site generator: no server runtime, API routes or image optimizer.
 * `trailingSlash` emits `route/index.html`, which Tauri's asset protocol
 * resolves reliably on every platform.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
