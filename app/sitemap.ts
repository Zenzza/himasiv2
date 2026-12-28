import type { MetadataRoute } from "next";
import { getPublishedBerita } from "@/lib/supabase/berita";
import { getInformasiTerbit } from "@/lib/supabase/informasi";

// Tanpa ini sitemap dibekukan saat build dan info baru tidak pernah masuk
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://himasi.web.id";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/berita`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/informasi`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/oprec`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/profil`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tentang`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/kalender`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/voting`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/apresiasi`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/sertifikat`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  // Diambil terpisah: satu sumber yang gagal tidak menghilangkan yang lain
  const [berita, info] = await Promise.allSettled([getPublishedBerita(), getInformasiTerbit()]);

  const beritaRoutes: MetadataRoute.Sitemap =
    berita.status === "fulfilled"
      ? berita.value.map((article) => ({
          url: `${baseUrl}/berita/${article.slug}`,
          lastModified: new Date(article.published_at || article.created_at || Date.now()),
          changeFrequency: "weekly",
          priority: 0.7,
        }))
      : [];
  const infoRoutes: MetadataRoute.Sitemap =
    info.status === "fulfilled"
      ? info.value.map((item) => ({
          url: `${baseUrl}/informasi/${item.slug}`,
          lastModified: new Date(item.dicek_pada),
          changeFrequency: "weekly",
          priority: 0.7,
        }))
      : [];

  return [...staticRoutes, ...beritaRoutes, ...infoRoutes];
}
