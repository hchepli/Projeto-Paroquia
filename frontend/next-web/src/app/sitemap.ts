import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { navigation } from "@/data/navigation";
import { getSiteUrl } from "@/lib/siteUrl";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = getSiteUrl();
  return navigation.map((item) => ({ url: `${base}${item.href === "/" ? "" : item.href}` }));
}