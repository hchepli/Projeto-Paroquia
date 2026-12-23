// Endereço público do site, sem barra no final. Usado no robots e no sitemap.
export function getSiteUrl(): string {
  return (process.env.SITE_URL || "http://localhost:3002").replace(/\/+$/, "");
}