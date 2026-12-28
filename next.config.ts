import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The PDF is written with fonts that are read from disk.
  outputFileTracingIncludes: { "/invoices/[[]id]/pdf": ["./src/assets/fonts/*.ttf"] },
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }];
  },
  // Addresses of the first version
  async redirects() {
    return [{ source: "/trips/history", destination: "/trips", permanent: false }, { source: "/trips/history/:id", destination: "/trips/:id", permanent: false }];
  },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};

export default nextConfig;
