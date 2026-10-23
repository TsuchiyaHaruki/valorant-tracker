import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // next/image で外部画像を使うには、許可するホストの明示が必要
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.valorant-api.com",
      },
    ],
  },
};

export default nextConfig;
