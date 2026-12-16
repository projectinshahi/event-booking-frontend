import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // AVIF first (smallest), WebP for browsers without it.
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // Already on by default for lucide-react in Next 16; listed so the intent is explicit.
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
