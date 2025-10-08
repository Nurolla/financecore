/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Public runtime config
  publicRuntimeConfig: {
    apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost/api',
    wsUrl: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8085',
    environment: process.env.NODE_ENV || 'development',
  },
  
  // Images configuration
  images: {
    domains: [
      'localhost',
      '127.0.0.1',
      'financecore.com'
    ],
    formats: ['image/webp', 'image/avif'],
  },
  
  // Headers configuration
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
    ];
  },
  
  // Redirects
  async redirects() {
    return [
      {
        source: '/login',
        destination: '/auth/login',
        permanent: true,
      },
    ];
  },
  
  // Output configuration for Docker
  output: 'standalone',
  
  // Disable powered by header
  poweredByHeader: false,
};

module.exports = nextConfig;

module.exports = nextConfig;