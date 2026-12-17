import type { Metadata } from "next";
import { Shake404 } from "@/components/Shake404";
import { getSiteConfig } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: "Page not found (404)",
    description: `This page could not be found on ${site.siteName}. Shake the window: the 404 is buried in real desert sand.`,
    robots: { index: false },
  };
}

/** Next.js renders this for every URL that doesn't match a route. */
export default function NotFound() {
  return <Shake404 home="/" />;
}
