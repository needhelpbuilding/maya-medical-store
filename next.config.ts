import type { NextConfig } from "next";

// Static export: Vercel serves only the built pages and components. All data,
// auth and storage live in Supabase, and every write is checked there by
// row-level security. Security headers are set in vercel.json (a static
// export cannot set them from here).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
