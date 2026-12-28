import type { NextConfig } from "next";
import path from "node:path";

let rawApi = process.env.NEXT_PUBLIC_BASE_URL || process.env.BACKEND_URL || "http://127.0.0.1:8001";
if (rawApi && !rawApi.startsWith('http://') && !rawApi.startsWith('https://')) {
  rawApi = `https://${rawApi}`;
}
const API_URL = rawApi;

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname, ".."),
  },
  allowedDevOrigins: ['127.0.2.2', '192.168.0.187', 'localhost'],
  async headers() {
    return [
      {
        source: '/assets/v1/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${API_URL}/api/v1/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${API_URL}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
