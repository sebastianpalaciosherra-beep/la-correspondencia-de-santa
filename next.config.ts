import type { NextConfig } from 'next';

const STATIC_ASSET_CACHE_HEADER = {
  key: 'Cache-Control',
  value: 'public, max-age=86400, stale-while-revalidate=604800',
};

const nextConfig: NextConfig = {
  output: 'standalone',
  compress: true,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/models/:path*',
        headers: [STATIC_ASSET_CACHE_HEADER],
      },
      {
        source: '/audio/:path*',
        headers: [STATIC_ASSET_CACHE_HEADER],
      },
      {
        source: '/draco/:path*',
        headers: [STATIC_ASSET_CACHE_HEADER],
      },
      {
        source: '/:all*(glb|gltf|mp3|wav|ogg|png|jpg|jpeg|webp|svg|woff2)',
        headers: [STATIC_ASSET_CACHE_HEADER],
      },
    ];
  },
};

export default nextConfig;
