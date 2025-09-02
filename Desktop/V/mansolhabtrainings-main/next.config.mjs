/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { hostname: 'img.clerk.com'},
      { hostname: 'mansolehubtraining.largifysolutions.com'}
    ]
  },
  // For App Router API routes
  experimental: {
    serverComponentsExternalPackages: ['basic-ftp'],
  },
  // Production optimizations
  swcMinify: true,
  poweredByHeader: false,
  
  // Security and third-party cookie compliance headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          }
        ],
      },
    ];
  },
  
  // Hostinger deployment optimization
  output: 'standalone',
  trailingSlash: false,
  
  // Environment-specific settings
  env: {
    CUSTOM_KEY: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  },
};

export default nextConfig;
