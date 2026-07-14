import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    // Multiple lockfiles exist in parent directories; pin the root here.
    root: path.join(__dirname),
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ hostname: "*" }],
  },
};

export default nextConfig;
