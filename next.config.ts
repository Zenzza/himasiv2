import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // hanya berkas publik proyek ini, tanpa query: /_next/image bisa dipanggil siapa pun
      {
        protocol: "https",
        hostname: "rtbtgmtxyhljbltroyra.supabase.co",
        pathname: "/storage/v1/object/public/**",
        search: "",
      },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.atmaluhur.ac.id" },
    ],
  },
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },
  async redirects() {
    return [
      // Halaman lama berisi daftar tetap dan formulir yang tidak menyimpan; Apresia-SI penggantinya
      { source: "/prestasi", destination: "/apresiasi", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:all*(svg|jpg|jpeg|png|webp|avif|ico)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Content-Security-Policy",
            value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
