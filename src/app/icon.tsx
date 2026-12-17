import { ImageResponse } from "next/og";
import { getSiteConfig, validSiteUrl } from "@/lib/site";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icon() {
  const site = await getSiteConfig();
  const raw = site.faviconUrl || site.logoUrl || "/images/logo.webp";
  const url = new URL(raw, validSiteUrl(site.siteUrl)).toString();

  try {
    const res = await fetch(url, { cache: "no-store" });
    const ct = res.headers.get("content-type") || contentType;
    if (res.ok && ct.startsWith("image/")) {
      const buf = await res.arrayBuffer();
      return new Response(buf, {
        headers: {
          "content-type": ct,
          "cache-control": "public, max-age=300, s-maxage=300",
        },
      });
    }
  } catch {
    // fall through to branded fallback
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
          background: "#141210",
          color: "#d47a4a",
          fontSize: 40,
          fontWeight: 700,
        }}
      >
        {site.siteShortName.charAt(0).toUpperCase()}
      </div>
    ),
    size
  );
}
