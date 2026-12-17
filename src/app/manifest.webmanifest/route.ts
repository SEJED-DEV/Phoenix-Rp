import { NextResponse } from "next/server";
import { getSiteConfig } from "@/lib/site";

export async function GET() {
  const site = await getSiteConfig();
  return NextResponse.json(
    {
      name: site.siteName,
      short_name: site.siteShortName || "Phoenix RP",
      description: site.tagline,
      start_url: "/",
      display: "standalone",
      background_color: "#0a0808",
      theme_color: "#0a0808",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
        { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
      ]
    },
    { headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" } }
  );
}
