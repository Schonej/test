// next.config.ts
import type { NextConfig } from "next";

/** Domains you want to allow for <Image /> (add as needed) */
const IMAGE_DOMAINS = [
  "smartwrestlingtracker.com",
  "smartwrestler.team",
  "res.cloudinary.com",
  // add more here as you need
];

/** Next.js Config */
const nextConfig: NextConfig = {
  // Enable React strict mode for highlighting potential issues
  reactStrictMode: true,

  // Allow SVG imports as React components
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      issuer: /\.[jt]sx?$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },

  // Static image domains for <Image /> usage (add or remove as needed)
  images: {
    domains: IMAGE_DOMAINS,
    // deviceSizes: [320, 420, 768, 1024, 1200], // Customize breakpoints if desired
    // formats: ["image/avif", "image/webp"], // Enable next-gen formats
  },

  // Uncomment to support a basePath if deploying to a subdirectory (e.g. '/app')
  // basePath: "/app",

  // Enable future Webpack 5 features (if needed)
  experimental: {
    // appDir: true, // If using the `/app` directory for routing (Next.js 13+)
    // newNextLinkBehavior: true,
  },

  // Source maps in production (useful for debugging Vercel builds)
  productionBrowserSourceMaps: true,

  // Enable Brotli/Gzip compression (served by Vercel/Nginx anyway)
  compress: true,

  // Custom HTTP headers (example template)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Add more security headers as you like
        ],
      },
    ];
  },

  // Custom rewrites (add future proxies, API rewrites, etc. here)
  async rewrites() {
    return [
      // {
      //   source: "/old-route",
      //   destination: "/new-route",
      // },
    ];
  },

  // (Optional) Redirects example
  async redirects() {
    return [
      // {
      //   source: "/legacy-page",
      //   destination: "/new-page",
      //   permanent: true,
      // },
    ];
  },

  // Add any other Next.js config you need...
};

export default nextConfig;
