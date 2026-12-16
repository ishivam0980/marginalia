export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/dashboard", "/review", "/practice", "/bookmarks", "/notes", "/plans", "/insights", "/stories", "/signin"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
