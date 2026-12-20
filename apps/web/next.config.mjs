/** Plain JS on purpose: the cPanel server cannot run SWC (old glibc),
 *  and Next.js must transpile a next.config.ts at every server start. */


// Strict CSP for production. Next.js injects inline bootstrap scripts, so
// 'unsafe-inline' is needed for scripts without a nonce setup; everything else
// is limited to this origin. Development needs eval + the local API port.
const isProd = process.env.NODE_ENV === 'production';
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isProd ? '' : ' http://localhost:3001 http://127.0.0.1:3001 ws:'}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: contentSecurityPolicy,
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self)',
  },
];

/** @type {import("next").NextConfig} */
const nextConfig = {
  /* config options here */
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    '*.trycloudflare.com',
    'localhost:3000',
    '127.0.0.1:3000',
  ],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // HTML must never be cached by the proxy in front of the app: a page cached for a
        // year kept pointing at JS files from a previous deploy ("Application System fault").
        source: '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
        headers: [{ key: 'Cache-Control', value: 'no-store, must-revalidate' }],
      },
    ];
  },
  async rewrites() {
    const internalApiUrl =
      process.env.API_INTERNAL_URL ||
      process.env.INTERNAL_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      (process.env.NODE_ENV === 'production'
        ? 'https://apperp.yecindia.com/api'
        : 'http://localhost:3001');

    const apiTarget = internalApiUrl
      .replace(/\/api\/v1\/?$/, '')
      .replace(/\/api\/?$/, '')
      .replace(/\/+$/, '');

    // Preserve the /api mount for production subdomains (e.g. apperp/apptest.yecindia.com/api)
    const apiBasePath = /\/api(\/v1)?\/?$/.test(internalApiUrl)
      ? `${apiTarget}/api`
      : apiTarget;

    return [
      {
        source: '/api-proxy/:path*',
        destination: `${apiBasePath}/:path*`,
      },
      {
        source: '/api/v1/:path*',
        destination: `${apiBasePath}/:path*`,
      },
      {
        source: '/auth/:path*',
        destination: `${apiBasePath}/auth/:path*`,
      },
      {
        source: '/projects/:path*',
        destination: `${apiBasePath}/projects/:path*`,
      },
      {
        source: '/submissions/:path*',
        destination: `${apiBasePath}/submissions/:path*`,
      },
      {
        source: '/activities/:path*',
        destination: `${apiBasePath}/activities/:path*`,
      },
      {
        source: '/attendance/:path*',
        destination: `${apiBasePath}/attendance/:path*`,
      },
      {
        source: '/users/:path*',
        destination: `${apiBasePath}/users/:path*`,
      },
      {
        source: '/dprs/:path*',
        destination: `${apiBasePath}/dprs/:path*`,
      },
      {
        source: '/audit/:path*',
        destination: `${apiBasePath}/audit/:path*`,
      },
    ];
  },
};

export default nextConfig;
