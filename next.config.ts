import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O Admin SDK traz o gRPC; mantê-lo fora do bundle acelera o build.
  serverExternalPackages: ["firebase-admin"],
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
