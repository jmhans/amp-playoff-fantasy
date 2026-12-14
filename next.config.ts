import type { NextConfig } from "next";

// Served under the actfansports hub at /playoffs (Next multi-zones): the hub's address rewrites
// /playoffs/* here. Login/logout live on the hub, not here — see @actfan/shared/paths.
const BASE_PATH = '/playoffs';
const HUB_URL = 'https://actfansports.vercel.app';

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
  transpilePackages: ['@actfan/shared'],
  experimental: {
    // Server actions are posted from the hub's address, not this app's own.
    serverActions: { allowedOrigins: ['actfansports.vercel.app', 'localhost:3000'] },
  },
  async redirects() {
    // Production only: old bookmarks to amp-playoff-fantasy.vercel.app/<page> go to the same page
    // on the hub. Paths already under /playoffs (how the hub reaches this app) are left alone.
    if (process.env.VERCEL_ENV !== 'production') return [];
    return [
      {
        source: '/:path((?!playoffs(?:/|$)).*)',
        destination: `${HUB_URL}${BASE_PATH}/:path`,
        basePath: false,
        permanent: false,
      },
    ];
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
