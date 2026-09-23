import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:8001";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.2.2', '192.168.0.187', 'localhost'],
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${API_URL}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
