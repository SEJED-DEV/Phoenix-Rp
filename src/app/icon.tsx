import { ImageResponse } from "next/og";
import { getSiteConfig, validSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
  const site = await getSiteConfig();
  const defaultLogo = "/images/logo.webp";
  const preferred = site.faviconUrl && site.faviconUrl !== defaultLogo
    ? site.faviconUrl
    : site.logoUrl || site.faviconUrl || defaultLogo;
  const candidates = [...new Set([preferred, site.logoUrl, defaultLogo].filter(Boolean))];

  for (const candidate of candidates) {
    try {
      const url = new URL(candidate, validSiteUrl(site.siteUrl));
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
          color: "#e6905f",
          fontSize: 44,
          fontWeight: 800,
        }}
      >
        ✦
      </div>
    ),
    size
  );
}
