// @ts-check
const {
  PHASE_PRODUCTION_BUILD,
  PHASE_DEVELOPMENT_SERVER,
} = require("next/constants");

/** @type {import("next").NextConfig} */
const nextConfig = {
  // Hostinger publishes the generated .next/standalone/server.js entry point.
  output: "standalone",
  // Keep Flight headers visible so Markdown negotiation never replaces app navigation.
  skipProxyUrlNormalize: true,
  async redirects() {
    return [
      "/products",
      "/find-our-products",
      "/products/:slug",
      "/about",
      "/dairy",
      "/contact",
      "/terms",
    ].map((source) => ({
      source,
      destination: `/fr${source}`,
      permanent: true,
    }));
  },
  async headers() {
    return [
      {
        source: "/:lang(fr|en)/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/yola-media/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/brand/spin/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/films/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
  devIndicators: false,
  images: {
    imageSizes: [48, 96, 192, 256, 320],
    deviceSizes: [448, 480, 576, 640, 768, 800, 1080, 1200],
    formats: ["image/avif", "image/webp"],
  },
};

/** @param {string} phase */
module.exports = async (phase) => {
  if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER) {
    const prefix = await require("./scripts/brand-images.cjs")();
    return { ...nextConfig, env: { NEXT_PUBLIC_YOLA_MEDIA: prefix } };
  }
  return nextConfig;
};
