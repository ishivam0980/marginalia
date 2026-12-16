export default function manifest() {
  return {
    name: "Interview Guides Hub",
    short_name: "Guides Hub",
    description: "Editorial-modern interview study guides",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f0e6",
    theme_color: "#f5f0e6",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Review", url: "/review" },
      { name: "Practice", url: "/practice" },
      { name: "Search", url: "/search" },
    ],
  };
}
