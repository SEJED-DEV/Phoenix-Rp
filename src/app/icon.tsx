import { ImageResponse } from "next/og";
import { getSiteConfig, validSiteUrl } from "@/lib/site";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
  const site = await getSiteConfig();
  const defaultLogo = "/images/logo.webp";
  // Resolve relative uploads against the deployed app host, not a possibly legacy canonical URL.
  const assetBaseUrl = validSiteUrl(process.env.NEXT_PUBLIC_SITE_URL || site.siteUrl);
  const candidates = [...new Set([site.logoUrl, site.faviconUrl, defaultLogo].filter(Boolean))];

  for (const candidate of candidates) {
    try {
      const url = new URL(candidate, assetBaseUrl);
      const res = await fetch(url, { cache: "no-store" });
      const type = res.headers.get("content-type") || "";
      if (res.ok && type.startsWith("image/")) {
        return new Response(await res.arrayBuffer(), {
          headers: {
            "content-type": type,
            "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
            "cdn-cache-control": "no-store",
          },
        });
      }
    } catch {
      // Try the next configured logo source.
    }
  }

  // Keep the fallback entirely CSS-based so image generation never needs
  // to download a font for a text or symbol glyph.
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 14,
          background: "#141210",
        }}
      >
        <div
          style={{
            width: 25,
            height: 25,
            borderRadius: 5,
            background: "#e6905f",
            transform: "rotate(45deg)",
          }}
        />
      </div>
    ),
    size
  );
}
