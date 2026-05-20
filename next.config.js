/** @type {import('next').NextConfig} */

const isProd = process.env.NODE_ENV === 'production'

// next-pwa uses webpack — only wrap in production builds
// Dev uses Turbopack (Next 16 default) which doesn't support next-pwa's webpack plugins
const withPWA = isProd
  ? require('next-pwa')({
      dest: 'public',
      register: true,
      skipWaiting: true,
    })
  : (config) => config

const nextConfig = {
  // Silence the "webpack config but no turbopack config" warning
  turbopack: {},
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.in',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
}

module.exports = withPWA(nextConfig)
