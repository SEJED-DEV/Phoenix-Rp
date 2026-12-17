const FALLBACK = "https://next.phoenixrp.online";

export function getSiteUrl(requestOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const base =
    process.env.NODE_ENV === "production" && configured
      ? configured
      : requestOrigin || configured || FALLBACK;
  return base.replace(/\/+$/, "");
}
