import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds the static demo that the portfolio case study embeds
// at /kushari-app (see scripts/build-demo.mjs). Otherwise the usual server build.
const isStaticDemo = !!process.env.STATIC_EXPORT;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: isStaticDemo ? "export" : "standalone",
  ...(isStaticDemo && {
    basePath: "/kushari-app",
    trailingSlash: true,
    images: { unoptimized: true },
  }),
  experimental: {
    viewTransition: true,
  },
};

export default nextConfig;
