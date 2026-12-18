import type { NextConfig } from "next";

// cacheComponents is off on purpose for v1: almost every screen depends on the
// signed-in user, so we render dynamically and keep the mental model simple.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
